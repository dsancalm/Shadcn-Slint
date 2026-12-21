//! Puente entre la página del playground y el intérprete de Slint.
//!
//! La página llama a `render(source, url, load_file, canvas_id, component)`: compila el
//! código, devuelve los diagnósticos y, si no hay errores, pinta el componente en el canvas.
//! Los `import` se resuelven con `load_file`, que la página implementa con `fetch`.
#![cfg(target_arch = "wasm32")]

use std::cell::RefCell;
use std::path::PathBuf;

use slint_interpreter::{
    ComponentDefinition, ComponentHandle, ComponentInstance, Compiler, DiagnosticLevel,
};
use wasm_bindgen::prelude::*;

thread_local! {
    /// Canvas que usará la próxima ventana que cree el backend.
    static NEXT_CANVAS: RefCell<Option<String>> = const { RefCell::new(None) };
    /// Componente que se está mostrando.
    static CURRENT: RefCell<Option<ComponentInstance>> = const { RefCell::new(None) };
    /// El bucle de eventos se arranca una sola vez, con el primer componente que se muestra.
    static EVENT_LOOP_STARTED: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

#[wasm_bindgen(start)]
pub fn init() -> Result<(), JsValue> {
    console_error_panic_hook::set_once();
    let backend = i_slint_backend_winit::Backend::builder()
        .with_spawn_event_loop(true)
        .with_window_attributes_hook(|attrs| {
            use i_slint_backend_winit::winit::platform::web::WindowAttributesExtWebSys;
            match NEXT_CANVAS.with(|c| c.borrow_mut().take()) {
                // `with_active(false)`: que crear la ventana no haga scroll en la página.
                Some(id) => attrs.with_canvas(Some(canvas(&id))).with_active(false),
                None => attrs,
            }
        })
        .build()
        .map_err(to_js)?;
    slint::platform::set_platform(Box::new(backend)).map_err(to_js)
}

fn canvas(id: &str) -> web_sys::HtmlCanvasElement {
    web_sys::window()
        .and_then(|w| w.document())
        .and_then(|d| d.get_element_by_id(id))
        .and_then(|e| e.dyn_into().ok())
        .unwrap_or_else(|| panic!("no existe un <canvas id=\"{id}\">"))
}

fn to_js(e: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&e.to_string())
}

/// Compila `source` (cuya ruta virtual es `url`) y, si compila, muestra en el canvas el
/// componente exportado `component`.
///
/// `load_file(ruta)` devuelve una promesa con el texto del fichero importado, o `null`
/// si no existe. Devuelve la lista de diagnósticos:
/// `{ level: "error" | "warning", message, file, line, column }`.
#[wasm_bindgen]
pub async fn render(
    source: String,
    url: String,
    load_file: js_sys::Function,
    canvas_id: String,
    component: String,
) -> Result<js_sys::Array, JsValue> {
    let mut compiler = Compiler::default();
    compiler.set_file_loader(move |path| {
        let promise = load_file.call1(&JsValue::NULL, &JsValue::from_str(&path.to_string_lossy()));
        Box::pin(async move {
            let text = match promise {
                Ok(p) => wasm_bindgen_futures::JsFuture::from(js_sys::Promise::from(p)).await,
                Err(e) => Err(e),
            };
            Some(match text {
                Ok(t) if t.is_null() => Err(std::io::ErrorKind::NotFound.into()),
                Ok(t) => Ok(t.as_string().unwrap_or_default()),
                Err(e) => Err(std::io::Error::other(format!("{e:?}"))),
            })
        })
    });

    let result = compiler.build_from_source(source, PathBuf::from(url)).await;
    let diagnostics = js_sys::Array::new();
    let mut has_errors = false;
    for d in result.diagnostics() {
        has_errors |= d.level() == DiagnosticLevel::Error;
        diagnostics.push(&diagnostic(&d)?);
    }
    if has_errors {
        return Ok(diagnostics);
    }
    let Some(definition) = result.component(&component) else {
        return Err(JsValue::from_str(&format!("el código no exporta el componente {component}")));
    };
    show(definition, canvas_id)?;
    Ok(diagnostics)
}

fn diagnostic(d: &slint_interpreter::Diagnostic) -> Result<JsValue, JsValue> {
    let (line, column) = d.line_column();
    let level = if d.level() == DiagnosticLevel::Error { "error" } else { "warning" };
    let file = d.source_file().map(|p| p.to_string_lossy().into_owned()).unwrap_or_default();
    let o = js_sys::Object::new();
    js_sys::Reflect::set(&o, &"level".into(), &level.into())?;
    js_sys::Reflect::set(&o, &"message".into(), &d.message().into())?;
    js_sys::Reflect::set(&o, &"file".into(), &file.into())?;
    js_sys::Reflect::set(&o, &"line".into(), &(line as f64).into())?;
    js_sys::Reflect::set(&o, &"column".into(), &(column as f64).into())?;
    Ok(o.into())
}

/// Muestra `definition` en el canvas `canvas_id` y retira el componente anterior.
///
/// Cada ventana del backend necesita su propio canvas, así que la página crea uno nuevo
/// en cada render y quita el viejo.
fn show(definition: ComponentDefinition, canvas_id: String) -> Result<(), JsValue> {
    if let Some(old) = CURRENT.with(|c| c.borrow_mut().take()) {
        old.hide().map_err(to_js)?;
    }
    NEXT_CANVAS.with(|c| *c.borrow_mut() = Some(canvas_id));
    let instance = definition.create().map_err(to_js)?;
    instance.show().map_err(to_js)?;
    CURRENT.with(|c| *c.borrow_mut() = Some(instance));
    if !EVENT_LOOP_STARTED.replace(true) {
        // Con `with_spawn_event_loop` solo arranca el bucle: no bloquea.
        slint_interpreter::run_event_loop().map_err(to_js)?;
    }
    Ok(())
}

/// Cambia el tema del componente que se ve: `mode` es `light` o `dark`, `base_color` un valor
/// de `BaseColor` (`neutral`, `zinc`…) y `theme_color` uno de `ThemeColor` (`default`, `blue`…).
/// El global `Theme` tiene que estar exportado en el fichero principal. Devuelve `false` si no
/// hay componente o no tiene ese global.
#[wasm_bindgen]
pub fn set_theme(mode: String, base_color: String, theme_color: String) -> bool {
    use slint_interpreter::Value;
    CURRENT.with(|c| {
        let current = c.borrow();
        let Some(instance) = current.as_ref() else { return false };
        let set = |prop: &str, ty: &str, value: String| {
            instance.set_global_property("Theme", prop, Value::EnumerationValue(ty.into(), value)).is_ok()
        };
        set("mode", "ThemeMode", mode) & set("base-color", "BaseColor", base_color) & set("theme-color", "ThemeColor", theme_color)
    })
}

/// Ajusta la ventana al hueco donde se muestra (`width` × `height`, px lógicos), sin bajar
/// del tamaño natural de la demo si el envoltorio lo expone: lo que no quepa, se desplaza.
#[wasm_bindgen]
pub fn resize(width: f32, height: f32) {
    CURRENT.with(|c| {
        let Some(instance) = c.borrow().as_ref().map(|i| i.clone_strong()) else { return };
        let natural = |prop: &str| match instance.get_property(prop) {
            Ok(slint_interpreter::Value::Number(n)) => n as f32,
            _ => 0.,
        };
        let size = slint::LogicalSize::new(width.max(natural("natural-width")), height.max(natural("natural-height")));
        instance.window().set_size(size);
    })
}
