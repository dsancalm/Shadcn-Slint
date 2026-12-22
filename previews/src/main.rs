//! Renders every demo in `previews/demos/` to PNG (dark + light) with Slint's
//! software renderer, so the docs site can show real Slint output.
//!
//! Usage: previews <registry-dir> <demos-dir> <out-dir> [only-name...]
//!
//! `<demos-dir>/<item>.slint` is an item's demo and `<demos-dir>/<item>/<slug>.slint`
//! one of its examples, named `<item>/<slug>`. `only-name` also takes `<item>/`
//! (every example of the item).
//!
//! `<registry-dir>` is the repo's `registry/`. Its contents are copied to
//! `<work>/ui/` (the layout a user gets by copying the files into their `ui/`),
//! and each demo is copied next to them as `<work>/ui/<name>.slint`, so demo
//! imports read exactly like the user's own `ui/app.slint`:
//! `import { Button } from "components/button.slint";`
//!
//! Demo header directives (comment lines starting with `//!`):
//!   //! size: 720x360          canvas size in logical px (default 720x360)
//!   //! set: open=true         property binding applied to the demo instance
//!                            (so the shown code keeps realistic defaults)
//!   //! click: 360,180         left click at a logical position (opens popups)
//!   //! rclick: 360,180        right click (context menus)
//!   //! hover: 360,180         move the pointer there (hover cards, tooltips)
//!   //! key: Tab               press and release a key (Tab, Enter, Space, Escape,
//!                            Up, Down, Left, Right, Home, End, PageUp, PageDown
//!                            or a single character) to show keyboard states
//!   //! title: Con icono       example title for the docs site (ignored here)
//!   //! fill                   the demo fills the whole canvas (full-window overlays)
//!   //! top                    pin the demo to the top (room for a popup below it)

use slint::platform::software_renderer::{MinimalSoftwareWindow, RepaintBufferType};
use slint::platform::{Platform, WindowAdapter, WindowEvent};
use slint::{PhysicalSize, Rgb8Pixel};
use slint_interpreter::{Compiler, ComponentHandle, Value};
use std::cell::{Cell, RefCell};
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::time::Duration;

const SCALE: f32 = 2.0;

struct SnapshotPlatform {
    window: RefCell<Option<Rc<MinimalSoftwareWindow>>>,
    time: Cell<Duration>,
}

/// Slint takes ownership of the platform, so it gets a shared handle and the
/// renderer keeps another one to reach the window and the mocked clock.
struct SharedPlatform(Rc<SnapshotPlatform>);

impl Platform for SharedPlatform {
    fn create_window_adapter(&self) -> Result<Rc<dyn WindowAdapter>, slint::PlatformError> {
        let w = MinimalSoftwareWindow::new(RepaintBufferType::NewBuffer);
        *self.0.window.borrow_mut() = Some(w.clone());
        Ok(w)
    }
    fn duration_since_start(&self) -> Duration {
        self.0.time.get()
    }
}

/// Input replayed before the frame is taken, in directive order.
enum Action {
    /// Pointer move, plus a click when `button` is set (no button = hover only).
    Pointer { button: Option<slint::platform::PointerEventButton>, x: f32, y: f32 },
    Key(slint::SharedString),
}

fn key_text(name: &str) -> Option<slint::SharedString> {
    use slint::platform::Key as K;
    let key = match name {
        "Tab" => K::Tab,
        "Enter" => K::Return,
        "Space" => K::Space,
        "Escape" => K::Escape,
        "Up" => K::UpArrow,
        "Down" => K::DownArrow,
        "Left" => K::LeftArrow,
        "Right" => K::RightArrow,
        "Home" => K::Home,
        "End" => K::End,
        "PageUp" => K::PageUp,
        "PageDown" => K::PageDown,
        _ if name.chars().count() == 1 => return Some(name.into()),
        _ => return None,
    };
    Some(key.into())
}

struct Demo {
    name: String,
    component: String,
    width: u32,
    height: u32,
    bindings: Vec<String>,
    actions: Vec<Action>,
    fill: bool,
    top: bool,
}

fn parse_demo(name: &str, src: &str) -> Result<Demo, String> {
    let mut demo = Demo { name: name.into(), component: String::new(), width: 720, height: 360, bindings: vec![], actions: vec![], fill: false, top: false };
    for line in src.lines() {
        // Directives start the line, as the web and the playground read them.
        if let Some(d) = line.trim_end().strip_prefix("//!") {
            let d = d.trim();
            if d == "fill" {
                demo.fill = true;
            } else if d == "top" {
                demo.top = true;
            } else if d.starts_with("title:") {
                // Read by the docs site.
            } else if let Some(size) = d.strip_prefix("size:") {
                let (w, h) = size.trim().split_once('x').ok_or(format!("{name}: bad size"))?;
                demo.width = w.parse().map_err(|_| format!("{name}: bad width"))?;
                demo.height = h.parse().map_err(|_| format!("{name}: bad height"))?;
            } else if let Some(set) = d.strip_prefix("set:") {
                let (k, v) = set.trim().split_once('=').ok_or(format!("{name}: bad set"))?;
                demo.bindings.push(format!("{}: {};", k.trim(), v.trim()));
            } else if let Some(key) = d.strip_prefix("key:") {
                let text = key_text(key.trim()).ok_or(format!("{name}: unknown key `{}`", key.trim()))?;
                demo.actions.push(Action::Key(text));
            } else if let Some((kind, pos)) = d.split_once(':').filter(|(k, _)| ["click", "rclick", "hover"].contains(k)) {
                let (x, y) = pos.trim().split_once(',').ok_or(format!("{name}: bad {kind}"))?;
                let x = x.trim().parse().map_err(|_| format!("{name}: bad x"))?;
                let y = y.trim().parse().map_err(|_| format!("{name}: bad y"))?;
                use slint::platform::PointerEventButton as B;
                let button = match kind { "click" => Some(B::Left), "rclick" => Some(B::Right), _ => None };
                demo.actions.push(Action::Pointer { button, x, y });
            } else {
                return Err(format!("{name}: unknown directive `//! {d}`"));
            }
        } else if demo.component.is_empty() {
            if let Some(rest) = line.trim().strip_prefix("export component ") {
                demo.component = rest.split(|c: char| c.is_whitespace() || c == '{').next().unwrap().to_string();
            }
        }
    }
    if demo.component.is_empty() {
        return Err(format!("{name}: no `export component` found"));
    }
    Ok(demo)
}

/// File stem of a demo inside `ui/`, flat so its imports read the same for demos and examples.
fn flat(name: &str) -> String {
    name.replace('/', "__")
}

fn wrapper_source(d: &Demo) -> String {
    let body = if d.fill {
        format!("{} {{ width: parent.width; height: parent.height; {} }}", d.component, d.bindings.join(" "))
    } else {
        format!(
            "VerticalLayout {{ alignment: {}; padding: 24px; HorizontalLayout {{ alignment: center; {} {{ {} }} }} }}",
            if d.top { "start" } else { "center" },
            d.component,
            d.bindings.join(" ")
        )
    };
    format!(
        r#"import {{ Theme }} from "theme/tokens.slint";
import {{ {comp} }} from "{name}.slint";
export {{ Theme }}
export component Snapshot inherits Window {{
    width: {w}px;
    height: {h}px;
    background: Theme.background;
    default-font-family: Theme.font-sans;
    {body}
}}
"#,
        comp = d.component,
        name = flat(&d.name),
        w = d.width,
        h = d.height,
    )
}

fn copy_dir(src: &Path, dst: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let to = dst.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_dir(&entry.path(), &to)?;
        } else {
            std::fs::copy(entry.path(), to)?;
        }
    }
    Ok(())
}

/// Every demo (`<item>`) and example (`<item>/<slug>`) with its path, sorted by name.
fn list_demos(dir: &Path) -> Vec<(String, PathBuf)> {
    let mut found = vec![];
    for path in std::fs::read_dir(dir).expect("read demos dir").filter_map(|e| e.ok().map(|e| e.path())) {
        let stem = path.file_stem().unwrap().to_string_lossy().to_string();
        if path.is_dir() {
            found.extend(list_demos(&path).into_iter().map(|(name, path)| (format!("{stem}/{name}"), path)));
        } else if path.extension().is_some_and(|x| x == "slint") {
            found.push((stem, path));
        }
    }
    found.sort();
    found
}

fn write_png(path: &Path, w: u32, h: u32, pixels: &[Rgb8Pixel]) -> Result<(), String> {
    let file = std::fs::File::create(path).map_err(|e| e.to_string())?;
    let mut enc = png::Encoder::new(std::io::BufWriter::new(file), w, h);
    enc.set_color(png::ColorType::Rgb);
    enc.set_depth(png::BitDepth::Eight);
    let mut writer = enc.write_header().map_err(|e| e.to_string())?;
    let bytes: Vec<u8> = pixels.iter().flat_map(|p| [p.r, p.g, p.b]).collect();
    writer.write_image_data(&bytes).map_err(|e| e.to_string())
}

/// Advances the mocked clock so every animation and timer reaches its end state.
fn settle(platform: &SnapshotPlatform) {
    for _ in 0..12 {
        platform.time.set(platform.time.get() + Duration::from_millis(250));
        slint::platform::update_timers_and_animations();
    }
}

fn render(platform: &SnapshotPlatform, ui: &Path, demo: &Demo, out: &Path) -> Result<(), String> {
    let wrapper = ui.join(format!("__snapshot_{}.slint", flat(&demo.name)));
    std::fs::write(&wrapper, wrapper_source(demo)).map_err(|e| e.to_string())?;

    let compiler = Compiler::default();
    let result = spin_on::spin_on(compiler.build_from_path(&wrapper));
    let errors: Vec<String> = result
        .diagnostics()
        .filter(|d| d.level() == slint_interpreter::DiagnosticLevel::Error)
        .map(|d| d.to_string())
        .collect();
    if !errors.is_empty() {
        return Err(errors.join("\n"));
    }
    let def = result.component("Snapshot").ok_or("Snapshot component missing")?;

    for mode in ["dark", "light"] {
        let instance = def.create().map_err(|e| e.to_string())?;
        instance
            .set_global_property("Theme", "mode", Value::EnumerationValue("ThemeMode".into(), mode.into()))
            .map_err(|e| format!("{e:?}"))?;
        let window = platform.window.borrow().clone().ok_or("no window")?;
        let (pw, ph) = ((demo.width as f32 * SCALE) as u32, (demo.height as f32 * SCALE) as u32);
        window.dispatch_event(WindowEvent::ScaleFactorChanged { scale_factor: SCALE });
        window.set_size(PhysicalSize::new(pw, ph));
        instance.show().map_err(|e| e.to_string())?;
        settle(platform);
        for action in &demo.actions {
            match action {
                Action::Pointer { button, x, y } => {
                    let position = slint::LogicalPosition::new(*x, *y);
                    window.dispatch_event(WindowEvent::PointerMoved { position });
                    settle(platform);
                    if let Some(button) = *button {
                        window.dispatch_event(WindowEvent::PointerPressed { position, button });
                        settle(platform);
                        window.dispatch_event(WindowEvent::PointerReleased { position, button });
                        settle(platform);
                    }
                }
                Action::Key(text) => {
                    window.dispatch_event(WindowEvent::KeyPressed { text: text.clone() });
                    window.dispatch_event(WindowEvent::KeyReleased { text: text.clone() });
                    settle(platform);
                }
            }
        }
        let mut buffer = vec![Rgb8Pixel::default(); (pw * ph) as usize];
        window.request_redraw();
        window.draw_if_needed(|r| {
            r.render(&mut buffer, pw as usize);
        });
        if buffer.iter().all(|p| *p == buffer[0]) {
            return Err(format!("{}: {mode} render is blank", demo.name));
        }
        write_png(&out.join(format!("{}-{}.png", demo.name, mode)), pw, ph, &buffer)?;
        instance.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 4 {
        eprintln!("usage: previews <registry-dir> <demos-dir> <out-dir> [only-name...]");
        std::process::exit(2);
    }
    let (registry, demos, out) = (PathBuf::from(&args[1]), PathBuf::from(&args[2]), PathBuf::from(&args[3]));
    let only: Vec<&String> = args[4..].iter().collect();

    let entries = list_demos(&demos);
    let wanted = |only: &str, name: &str| name == only || (only.ends_with('/') && name.starts_with(only));
    let missing: Vec<&String> = only.iter().copied().filter(|o| !entries.iter().any(|(name, _)| wanted(o, name))).collect();
    if !missing.is_empty() {
        eprintln!("no demo named: {}", missing.iter().map(|s| s.as_str()).collect::<Vec<_>>().join(", "));
        std::process::exit(1);
    }

    let work = std::env::temp_dir().join(format!("shadcn-slint-previews-{}", std::process::id()));
    let ui = work.join("ui");
    copy_dir(&registry, &ui).expect("copy registry");
    std::fs::create_dir_all(&out).expect("create out dir");

    let platform = Rc::new(SnapshotPlatform { window: RefCell::new(None), time: Cell::new(Duration::ZERO) });
    slint::platform::set_platform(Box::new(SharedPlatform(platform.clone()))).expect("set platform");

    let mut failed = vec![];
    let mut done = 0;
    for (name, path) in entries {
        if !only.is_empty() && !only.iter().any(|o| wanted(o, &name)) {
            continue;
        }
        std::fs::create_dir_all(out.join(&name).parent().unwrap()).expect("create out dir");
        let src = std::fs::read_to_string(&path).expect("read demo");
        std::fs::write(ui.join(format!("{}.slint", flat(&name))), &src).expect("copy demo");
        let res = parse_demo(&name, &src).and_then(|d| render(&platform, &ui, &d, &out));
        match res {
            Ok(()) => {
                done += 1;
                println!("ok    {name}");
            }
            Err(e) => {
                eprintln!("FAIL  {name}\n{e}\n");
                failed.push(name);
            }
        }
    }
    let _ = std::fs::remove_dir_all(&work);
    println!("\n{done} rendered, {} failed", failed.len());
    if !failed.is_empty() {
        eprintln!("failed: {}", failed.join(", "));
        std::process::exit(1);
    }
}
