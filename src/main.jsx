import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Aperture, ArrowUpRight, Bell, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, CloudUpload, Copy, Download, Ellipsis, FileImage,
  FolderOpen, Grid2X2, ImagePlus, LayoutDashboard, Layers3, Menu, Plus,
  Search, Settings2, Sparkles, WandSparkles, X, Zap
} from "lucide-react";
import "./style.css"; 
const AI_API_URL = "https://studio-flow-api.alinapavlova017.workers.dev/generate";

const kinds = [
  { id: "cards", name: "Карточки товаров", short: "Карточки", icon: Layers3, desc: "Продающие изображения для маркетплейсов", tone: "rose" },
  { id: "preview", name: "Превью", short: "Превью", icon: Aperture, desc: "Обложки для видео и публикаций", tone: "lavender" },
  { id: "avatar", name: "Аватарки", short: "Аватарки", icon: ImagePlus, desc: "Запоминающийся образ бренда", tone: "sand" },
  { id: "banner", name: "Баннеры", short: "Баннеры", icon: FileImage, desc: "Горизонтальные рекламные макеты", tone: "blue" },
  { id: "business", name: "Визитки", short: "Визитки", icon: Grid2X2, desc: "Цифровые и печатные визитки", tone: "green" }
];

const initialProjects = [
  { id: 1, title: "Коллекция весна", type: "Карточки товаров", date: "Сегодня", status: "Черновик", color: "peach", label: "NEW" },
  { id: 2, title: "Обложка YouTube", type: "Превью", date: "Вчера", status: "Готово", color: "lilac", label: "VIDEO" },
  { id: 3, title: "Визуал бренда", type: "Фирменный стиль", date: "18 декабря", status: "Готово", color: "sage", label: "BRAND" }
];

const steps = [
  ["brief", "Исходные данные", "Собираем информацию о задаче"],
  ["analysis", "Анализ и идея", "Формируем направление дизайна"],
  ["style", "Визуальная концепция", "Цвета, композиция и настроение"],
  ["creation", "Создание макета", "Готовим изображения и текст"],
  ["review", "Проверка", "Проверяем детали и читаемость"],
  ["result", "Готовый результат", "Сохраняем и экспортируем"]
];

function App() {
  const [page, setPage] = useState("home");
  const [projects, setProjects] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sf-projects")) || initialProjects; }
    catch { return initialProjects; }
  });
  const [project, setProject] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("cards");
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [uploaded, setUploaded] = useState([]);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [styleName, setStyleName] = useState("Нежный минимализм");
  const [accent, setAccent] = useState("#c98f91");
  const [headline, setHeadline] = useState("Детали, которые\nсоздают настроение");
  const [subline, setSubline] = useState("Коллекция с вниманием к каждой детали");
  const [toast, setToast] = useState("");
  const fileRef = useRef(null);

  useEffect(() => localStorage.setItem("sf-projects", JSON.stringify(projects)), [projects]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const selectedKind = kinds.find(k => k.id === kind) || kinds[0];
  const filtered = projects.filter(p => (p.title + p.type).toLowerCase().includes(search.toLowerCase()));

  function createProject() {
    setProject(null); setTitle(""); setBrief(""); setUploaded([]); setStep(0);
    setKind("cards"); setPage("create"); setMenuOpen(false);
  }
  function saveProject(status = "Черновик") {
    const name = title.trim() || "Новый проект";
    const id = project?.id || Date.now();
    const item = { id, title: name, type: selectedKind.name, date: "Только что", status, color: "peach", label: selectedKind.short.toUpperCase() };
    setProjects(prev => project ? prev.map(p => p.id === id ? item : p) : [item, ...prev]);
    setProject(item);
    setToast("Проект сохранён");
  }
  function openProject(p) {
    setProject(p); setTitle(p.title); setKind(kinds.find(k => k.name === p.type)?.id || "cards");
    setBrief(""); setUploaded([]); setStep(5); setPage("editor");
  }
  function addFiles(e) {
    const arr = Array.from(e.target.files || []).map(file => ({ name: file.name, url: URL.createObjectURL(file) }));
    setUploaded(prev => [...prev, ...arr]);
  }
async function startFlow() {
  if (!title.trim()) { setToast("Добавь название проекта"); return; }
  if (!brief.trim()) { setToast("Опиши идею для генерации"); return; }

  setRunning(true);
  setStep(1);

  try {
    setStep(2);
    const response = await fetch(AI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: `${selectedKind.name}. ${brief}. Стиль: ${styleName}`,
        width: 1024,
        height: 1024
      })
    });

    setStep(4);
    const data = await response.json();

    if (!data.ok) throw new Error(data.error || "Ошибка генерации");

    setToast("Картинка сгенерирована!");
    console.log("Base64 картинки:", data.imageBase64);

    const img = new Image();
    img.src = `data:${data.mimeType};base64,${data.imageBase64}`;
    img.style.maxWidth = "300px";
    document.body.appendChild(img);

  } catch (err) {
    console.error(err);
    setToast("Ошибка: " + err.message);
  } finally {
    setStep(5);
    setRunning(false);
    setPage("editor");
  }
}
  function exportText() {
    const content = `${headline}\n${subline}\n\nПроект: ${title || "Studio Flow"}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "studio-flow-макет.txt"; a.click(); URL.revokeObjectURL(url);
    setToast("Текст макета скачан");
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
      <div className="brand" onClick={() => { setPage("home"); setMenuOpen(false); }}>
        <div className="brand-mark"><Aperture size={21}/></div>
        <div><div className="brand-name">studio flow</div><div className="brand-caption">YOUR CREATIVE SPACE</div></div>
      </div>
      <button className="new-project" onClick={createProject}><Plus size={17}/> Новый проект</button>
      <div className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <nav>
        <button className={page === "home" ? "nav-item active" : "nav-item"} onClick={() => {setPage("home");setMenuOpen(false);}}><LayoutDashboard size={18}/> Обзор</button>
        <button className={page === "projects" ? "nav-item active" : "nav-item"} onClick={() => {setPage("projects");setMenuOpen(false);}}><FolderOpen size={18}/> Мои проекты <span className="nav-count">{projects.length}</span></button>
        <button className={page === "create" ? "nav-item active" : "nav-item"} onClick={createProject}><Sparkles size={18}/> Конвейер</button>
      </nav>
      <div className="nav-label second-label">БИБЛИОТЕКА</div>
      <nav>
        <button className="nav-item" onClick={() => setToast("Библиотека появится после подключения хранилища")}><Grid2X2 size={18}/> Мои материалы</button>
        <button className="nav-item" onClick={() => setToast("Настройки будут доступны в следующей версии")}><Settings2 size={18}/> Настройки</button>
      </nav>
      <div className="sidebar-bottom">
        <div className="plan-card"><div className="plan-icon"><Zap size={16}/></div><div><b>Творите свободно</b><span>Личная студия · Free first</span></div></div>
        <div className="profile"><div className="avatar">А</div><div className="profile-info"><b>Моя студия</b><span>Личное пространство</span></div><Ellipsis size={18}/></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={() => setMenuOpen(!menuOpen)}><Menu size={21}/></button>
        <div className="crumb"><span>Студия</span><ChevronRight size={14}/><b>{page === "home" ? "Обзор" : page === "projects" ? "Мои проекты" : page === "create" ? "Новый проект" : "Редактор"}</b></div>
        <div className="top-actions"><div className="status-pill"><span/> Все изменения сохранены</div><button className="icon-btn" onClick={() => setToast("Уведомлений пока нет")}><Bell size={18}/></button></div>
      </header>

      {page === "home" && <div className="content">
        <section className="welcome-row">
          <div><div className="eyebrow">ПОНЕДЕЛЬНИК · ТВОРЧЕСКОЕ ПРОСТРАНСТВО</div><h1>Идеи обретают<br/><em>красивую форму.</em></h1><p className="lead">Твоя личная дизайн-студия. Создавай визуальный контент<br className="desktop"/> для брендов, товаров и проектов в одном месте.</p><button className="primary-btn" onClick={createProject}><Sparkles size={17}/> Создать новый проект <ArrowUpRight size={16}/></button></div>
          <div className="hero-art"><div className="hero-note">THE ART OF<br/>GOOD DESIGN</div><div className="hero-circle"></div><div className="hero-card hero-card-one"><div className="mini-kicker">STUDIO / 026</div><div className="mini-flower">✳</div><b>Make it<br/>beautiful.</b></div><div className="hero-card hero-card-two"><div className="mini-photo"></div><span>MOOD<br/>BOARD 01</span></div><div className="hero-stamp">S<br/>F</div></div>
        </section>

        <section className="section-head"><div><div className="eyebrow">НАЧНИ С ИДЕИ</div><h2>Что будем создавать?</h2></div><span className="muted-small">Выбери формат проекта</span></section>
        <div className="type-grid">
          {kinds.map((k, i) => <button className={`type-card ${k.tone}`} key={k.id} onClick={() => {setKind(k.id);createProject();setKind(k.id);}}>
            <div className="type-top"><span className="type-icon"><k.icon size={19}/></span><ArrowUpRight size={17}/></div>
            <div className="type-name">{k.name}</div><div className="type-desc">{k.desc}</div>
            <div className="type-visual"><div className="visual-sheet"><div className="visual-line"/><div className="visual-shape"/></div></div>
          </button>)}
        </div>

        <section className="section-head projects-head"><div><div className="eyebrow">ТВОЯ РАБОТА</div><h2>Недавние проекты</h2></div><button className="text-link" onClick={() => setPage("projects")}>Все проекты <ArrowUpRight size={15}/></button></section>
        <div className="project-grid">
          {projects.slice(0,3).map(p => <ProjectCard key={p.id} p={p} onClick={() => openProject(p)}/>)}
          <button className="add-project-card" onClick={createProject}><span><Plus size={20}/></span><b>Начать с чистого листа</b><small>Новый проект</small></button>
        </div>
        <footer className="footer-note">STUDIO FLOW <span>·</span> пространство для смелых идей</footer>
      </div>}

      {page === "projects" && <div className="content page-content">
        <div className="page-title-row"><div><div className="eyebrow">ТВОЯ КОЛЛЕКЦИЯ</div><h1>Мои проекты<span className="title-dot">.</span></h1><p className="lead">Все идеи и макеты в одном пространстве.</p></div><button className="primary-btn" onClick={createProject}><Plus size={17}/> Новый проект</button></div>
        <div className="search-bar"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Найти проект..."/></div>
        <div className="project-grid all-projects">{filtered.map(p => <ProjectCard key={p.id} p={p} onClick={() => openProject(p)}/>)}</div>
        {filtered.length === 0 && <div className="empty-state">Ничего не найдено. Попробуй другое название.</div>}
      </div>}

      {page === "create" && <div className="content page-content">
        <button className="back-link" onClick={() => setPage("home")}><ChevronLeft size={17}/> Назад к обзору</button>
        <div className="page-title-row"><div><div className="eyebrow">НОВАЯ РАБОТА · ШАГ 01</div><h1>Создадим <em>что-то особенное.</em></h1><p className="lead">Расскажи о задаче — Studio Flow подготовит основу проекта.</p></div><div className="step-counter">01 <span>/ 06</span></div></div>
        <div className="create-layout">
          <div className="form-panel">
            <label className="field-label">ФОРМАТ ДИЗАЙНА</label>
            <div className="kind-picker">{kinds.map(k => <button key={k.id} onClick={() => setKind(k.id)} className={kind === k.id ? "kind-option selected" : "kind-option"}><k.icon size={17}/><span>{k.short}</span>{kind === k.id && <Check size={14}/>}</button>)}</div>
            <label className="field-label" htmlFor="project-title">НАЗВАНИЕ ПРОЕКТА</label>
            <input id="project-title" className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Например, Карточка новой коллекции"/>
            <label className="field-label" htmlFor="project-brief">ОПИШИ СВОЮ ИДЕЮ</label>
            <textarea id="project-brief" className="field textarea" value={brief} onChange={e => setBrief(e.target.value)} placeholder="Что за продукт или бренд? Какое настроение нужно передать? Для кого создаём дизайн?"/>
            <div className="upload-zone" onClick={() => fileRef.current?.click()}><input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addFiles}/><div className="upload-icon"><CloudUpload size={21}/></div><b>Добавить изображения</b><span>Фотографии товара, логотипы или референсы</span><small>JPG, PNG, WEBP</small></div>
            {uploaded.length > 0 && <div className="uploaded-list">{uploaded.map((f,i) => <div className="uploaded" key={i}><img src={f.url}/><span>{f.name}</span><button onClick={() => setUploaded(prev => prev.filter((_,j)=>j!==i))}><X size={14}/></button></div>)}</div>}
          </div>
          <aside className="side-panel">
            <div className="side-panel-head"><span className="eyebrow">ТВОЙ ПРОЕКТ</span><span className="live-dot">● Черновик</span></div>
            <div className="preview-cover"><div className="cover-top">STUDIO FLOW <span>CREATIVE / 01</span></div><div className="cover-art"><div className="cover-orb"></div><div className="cover-card"><small>DESIGN CONCEPT</small><b>{title || "Новая идея"}</b><span>{selectedKind.name}</span></div></div><div className="cover-bottom">IDEAS INTO FORM <span>2026</span></div></div>
            <div className="summary-row"><span>Формат</span><b>{selectedKind.name}</b></div><div className="summary-row"><span>Изображения</span><b>{uploaded.length} файлов</b></div>
            <div className="privacy-note"><Sparkles size={16}/><span>На следующих этапах ты сможешь менять стиль, текст и композицию.</span></div>
            <button className="primary-btn full" onClick={startFlow} disabled={running}>{running ? <><span className="spinner"/> Подготавливаем проект...</> : <><WandSparkles size={17}/> Запустить конвейер <ArrowUpRight size={16}/></>}</button>
            <div className="fine-print">Сейчас работает демонстрационный режим. Подключение AI-моделей — следующий этап.</div>
          </aside>
        </div>
        {running && <div className="progress-panel"><div className="progress-top"><b>Подготовка проекта</b><span>{Math.round(step/5*100)}%</span></div><div className="progress-track"><div style={{width:`${step/5*100}%`}}/></div><div className="progress-steps">{steps.slice(0,5).map((s,i)=><span className={i<=step?"done":""} key={s[0]}>{i<step?<Check size={13}/>:i+1} {s[1]}</span>)}</div></div>}
      </div>}

      {page === "editor" && <div className="content page-content">
        <button className="back-link" onClick={() => setPage("projects")}><ChevronLeft size={17}/> К проектам</button>
        <div className="editor-heading"><div><div className="eyebrow">РАБОЧАЯ ОБЛАСТЬ</div><h1>{title || project?.title || "Новый проект"}<span className="title-dot">.</span></h1><p className="lead">Настрой визуальную концепцию и текст макета.</p></div><button className="outline-btn" onClick={() => saveProject("Готово")}><Check size={16}/> Сохранить</button></div>
        <div className="editor-layout">
          <div className="editor-preview-wrap"><div className="canvas-toolbar"><span>ПРЕДПРОСМОТР · 01</span><span>100% <Ellipsis size={16}/></span></div><div className="design-canvas" style={{"--accent":accent}}><div className="canvas-kicker">STUDIO FLOW <span>COLLECTION / 2026</span></div><div className="canvas-art"><div className="canvas-sun"></div><div className="canvas-object"><div className="object-neck"/><div className="object-body"/></div><div className="canvas-side-note">A LITTLE<br/>MORE BEAUTY</div></div><div className="canvas-copy"><h2>{headline.split("\n").map((l,i)=><React.Fragment key={i}>{l}{i===0&&<br/>}</React.Fragment>)}</h2><p>{subline}</p></div><div className="canvas-footer"><span>DESIGNED WITH CARE</span><span>01 — 05</span></div></div><div className="canvas-caption"><span><span className="tiny-dot"/> Черновой макет</span><span>Изменения сохраняются в проекте</span></div></div>
          <div className="edit-panel"><div className="edit-panel-title"><div><div className="eyebrow">НАСТРОЙКИ</div><h3>Твой дизайн</h3></div><button className="icon-btn"><Settings2 size={18}/></button></div>
            <label className="field-label">ВИЗУАЛЬНОЕ НАПРАВЛЕНИЕ</label><div className="select-wrap"><select value={styleName} onChange={e=>setStyleName(e.target.value)}><option>Нежный минимализм</option><option>Редакционная эстетика</option><option>Современная классика</option><option>Яркий акцент</option></select><ChevronDown size={16}/></div>
            <label className="field-label">АКЦЕНТНЫЙ ЦВЕТ</label><div className="color-row">{["#c98f91","#b8a7c9","#b8aa8e","#78958a","#6d829a","#252525"].map(c=><button key={c} className={accent===c?"color-swatch chosen":"color-swatch"} style={{background:c}} onClick={()=>setAccent(c)}/>)}</div>
            <label className="field-label" htmlFor="headline">ЗАГОЛОВОК</label><textarea id="headline" className="field textarea short" value={headline} onChange={e=>setHeadline(e.target.value)}/>
            <label className="field-label" htmlFor="subline">ПОДЗАГОЛОВОК</label><input id="subline" className="field" value={subline} onChange={e=>setSubline(e.target.value)}/>
            <button className="outline-btn full" onClick={()=>setToast("Редактирование сохранено локально")}><Check size={16}/> Применить изменения</button>
            <button className="primary-btn full" onClick={exportText}><Download size={17}/> Экспортировать текст</button>
            <div className="privacy-note"><CircleHelp size={16}/><span>В этой версии редактируются текст и цвет. Визуальный редактор и экспорт изображений добавим на следующем этапе.</span></div>
          </div>
        </div>
        <div className="pipeline-strip"><div className="eyebrow">ЭТАПЫ КОНВЕЙЕРА</div><div className="pipeline-items">{steps.map((s,i)=><button key={s[0]} onClick={()=>setToast(i===0?"Исходные данные проекта":`Этап «${s[1]}» будет подключён к AI-конвейеру`)} className={i===5?"pipeline-current":""}><span>{i+1}</span><b>{s[1]}</b><small>{i===5?"Текущий этап":"Открыть этап"}</small></button>)}</div></div>
      </div>}
    </main>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    {menuOpen && <div className="mobile-scrim" onClick={()=>setMenuOpen(false)}></div>}
  </div>;
}

function ProjectCard({p,onClick}) {
  return <button className="project-card" onClick={onClick}><div className={`project-thumb ${p.color}`}><div className="thumb-label">{p.label}</div><div className="thumb-art"><div className="thumb-shape"/><div className="thumb-shape small"/></div><div className="thumb-word">{p.title}</div><span className="thumb-open"><ArrowUpRight size={17}/></span></div><div className="project-meta"><div><b>{p.title}</b><span>{p.type} · {p.date}</span></div><span className={`project-status ${p.status==="Готово"?"complete":""}`}>{p.status}</span></div></button>;
}

createRoot(document.getElementById("root")).render(<App/>);
