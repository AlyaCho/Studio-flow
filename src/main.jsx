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
  { id: "logo", name: "Логотипы", short: "Логотипы", icon: Aperture, desc: "Узнаваемая визуальная идентичность", tone: "sand" },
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
  const [outputCount, setOutputCount] = useState("1");
  const [cardPrompts, setCardPrompts] = useState(["", "", "", "", "", "", ""]);
  const [generatedImages, setGeneratedImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [editPrompt, setEditPrompt] = useState("");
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
    setKind("cards"); setOutputCount("1"); setCardPrompts(["", "", "", "", "", "", ""]);
    setGeneratedImages([]); setSelectedImage(0); setEditPrompt(""); setPage("create"); setMenuOpen(false);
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
    setBrief(""); setUploaded([]); setGeneratedImages([]); setSelectedImage(0); setStep(5); setPage("editor");
  }
  async function shrinkDataUrl(dataUrl) {
    const image = new Image();
    image.src = dataUrl;
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  }
  async function fileToModelData(file) {
    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = sourceUrl;
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    URL.revokeObjectURL(sourceUrl);
    return dataUrl;
  }
  async function addFiles(e) {
    const files = Array.from(e.target.files || []).filter(file => file.type.startsWith("image/"));
    try {
      const arr = await Promise.all(files.map(async file => ({
        name: file.name,
        url: URL.createObjectURL(file),
        dataUrl: await fileToModelData(file)
      })));
      setUploaded(prev => [...prev, ...arr].slice(0, 4));
      if (files.length > 4) setToast("Можно добавить максимум 4 изображения");
    } catch (error) {
      setToast("Не удалось прочитать одно из изображений");
    }
    e.target.value = "";
  }
async function startFlow() {
  if (!title.trim()) { setToast("Добавь название проекта"); return; }
  if (!brief.trim()) { setToast("Опиши идею для генерации"); return; }

  const total = Math.max(1, Math.min(7, Number(outputCount) || 1));
  setRunning(true);
  setGeneratedImages([]);
  setSelectedImage(0);
  setStep(1);
  const results = [];

  try {
    for (let i = 0; i < total; i++) {
      setStep(Math.min(4, 1 + Math.floor((i / total) * 4)));
      const individual = kind === "cards" && cardPrompts[i]?.trim()
        ? ` Содержание именно этой карточки: ${cardPrompts[i].trim()}.`
        : "";
      const prompt = `${selectedKind.name}. ${brief}. Стиль: ${styleName}.${individual} Создай законченный профессиональный дизайн. Важны аккуратная композиция, качественный свет, чистая типографика и визуальная иерархия. Не добавляй случайные надписи и водяные знаки.`;
      const response = await fetch(AI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          width: kind === "preview" || kind === "banner" ? 1024 : 1024,
          height: kind === "preview" || kind === "banner" ? 576 : 1024,
          ...(uploaded.length ? { imageBase64s: uploaded.map(file => file.dataUrl), mimeType: "image/jpeg" } : {})
        })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `Ошибка сервера (${response.status})`);
      results.push({ id: `${Date.now()}-${i}`, imageBase64: data.imageBase64, mimeType: data.mimeType || "image/png", prompt, label: `Вариант ${i + 1}` });
      setGeneratedImages([...results]);
    }
    setToast(`Готово! Создано изображений: ${results.length}`);
    saveProject("Готово");
    setPage("editor");
  } catch (err) {
    console.error(err);
    setToast("Не удалось создать изображение: " + err.message);
    if (results.length || uploaded.length) setPage("editor");
  } finally {
    setStep(5);
    setRunning(false);
  }
}
async function editCurrentImage() {
  if (!editPrompt.trim()) { setToast("Напиши, что нужно изменить"); return; }
  const current = generatedImages[selectedImage];
  const source = current?.imageBase64 || uploaded[0]?.dataUrl;
  if (!source) { setToast("Сначала создай изображение или загрузи исходное фото"); return; }
  setRunning(true);
  try {
    const smallSource = await shrinkDataUrl(source);
    const response = await fetch(AI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: `Отредактируй исходное изображение согласно инструкции. Сохрани важные объекты и их особенности, если пользователь не просит их менять. ${editPrompt.trim()}`,
        imageBase64: smallSource,
        mimeType: "image/jpeg",
        width: 1024,
        height: 1024
      })
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || `Ошибка сервера (${response.status})`);
    const updated = { id: `${Date.now()}`, imageBase64: data.imageBase64, mimeType: data.mimeType || "image/png", prompt: editPrompt, label: "Изменённый вариант" };
    setGeneratedImages(prev => [...prev, updated]);
    setSelectedImage(generatedImages.length);
    setEditPrompt("");
    setToast("Изменённый вариант готов");
  } catch (err) {
    setToast("Не удалось изменить изображение: " + err.message);
  } finally {
    setRunning(false);
  }
}
function downloadImage(item, index) {
  if (!item?.imageBase64) return;
  const link = document.createElement("a");
  link.href = `data:${item.mimeType || "image/png"};base64,${item.imageBase64}`;
  link.download = `studio-flow-${index + 1}.png`;
  link.click();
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
            <label className="field-label" htmlFor="output-count">КОЛИЧЕСТВО ИЗОБРАЖЕНИЙ</label>
            <div className="select-wrap"><select id="output-count" value={outputCount} onChange={e => setOutputCount(e.target.value)}>
              {(kind === "cards" ? [1, 3, 5, 7] : [1, 2, 3, 4]).map(n => <option key={n} value={n}>{n} {n === 1 ? "изображение" : "изображения"}</option>)}
            </select><ChevronDown size={16}/></div>
            {kind === "cards" && Number(outputCount) > 1 && <div className="individual-prompts"><label className="field-label">ОПИСАНИЕ КАЖДОЙ КАРТОЧКИ</label>
              {Array.from({ length: Number(outputCount) }, (_, i) => <div key={i}><span className="prompt-number">Карточка {i + 1}</span><textarea className="field textarea short" value={cardPrompts[i] || ""} onChange={e => setCardPrompts(prev => prev.map((v, j) => j === i ? e.target.value : v))} placeholder={[
                "Например: главное фото товара на светлом фоне",
                "Покажи преимущества и особенности товара",
                "Добавь инфографику с ключевыми характеристиками",
                "Покажи товар в использовании",
                "Сделай акцент на материалах и деталях",
                "Покажи размеры и комплектацию",
                "Финальная имиджевая карточка"
              ][i]}/></div>)}
            </div>}
            <div className="upload-zone" onClick={() => fileRef.current?.click()}><input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addFiles}/><div className="upload-icon"><CloudUpload size={21}/></div><b>Добавить изображения</b><span>Фотографии товара, логотипы или референсы</span><small>JPG, PNG, WEBP</small></div>
            {uploaded.length > 0 && <div className="uploaded-list">{uploaded.map((f,i) => <div className="uploaded" key={i}><img src={f.url}/><span>{f.name}</span><button onClick={() => setUploaded(prev => prev.filter((_,j)=>j!==i))}><X size={14}/></button></div>)}</div>}
          </div>
          <aside className="side-panel">
            <div className="side-panel-head"><span className="eyebrow">ТВОЙ ПРОЕКТ</span><span className="live-dot">● Черновик</span></div>
            <div className="preview-cover"><div className="cover-top">STUDIO FLOW <span>CREATIVE / 01</span></div><div className="cover-art"><div className="cover-orb"></div><div className="cover-card"><small>DESIGN CONCEPT</small><b>{title || "Новая идея"}</b><span>{selectedKind.name}</span></div></div><div className="cover-bottom">IDEAS INTO FORM <span>2026</span></div></div>
            <div className="summary-row"><span>Формат</span><b>{selectedKind.name}</b></div><div className="summary-row"><span>Исходные фото</span><b>{uploaded.length} файлов</b></div><div className="summary-row"><span>На генерацию</span><b>{outputCount} шт.</b></div>
            <div className="privacy-note"><Sparkles size={16}/><span>На следующих этапах ты сможешь менять стиль, текст и композицию.</span></div>
            <button className="primary-btn full" onClick={startFlow} disabled={running}>{running ? <><span className="spinner"/> Генерируем изображения...</> : <><WandSparkles size={17}/> Создать с помощью AI <ArrowUpRight size={16}/></>}</button>
            <div className="fine-print">Генерация выполняется через подключённый Cloudflare AI. Каждое изображение — отдельный запрос.</div>
          </aside>
        </div>
        {running && <div className="progress-panel"><div className="progress-top"><b>Генерация изображений</b><span>{Math.round(step/5*100)}%</span></div><div className="progress-track"><div style={{width:`${step/5*100}%`}}/></div><div className="progress-steps">{steps.slice(0,5).map((s,i)=><span className={i<=step?"done":""} key={s[0]}>{i<step?<Check size={13}/>:i+1} {s[1]}</span>)}</div></div>}
      </div>}

      {page === "editor" && <div className="content page-content">
        <button className="back-link" onClick={() => setPage("projects")}><ChevronLeft size={17}/> К проектам</button>
        <div className="editor-heading"><div><div className="eyebrow">РАБОЧАЯ ОБЛАСТЬ</div><h1>{title || project?.title || "Новый проект"}<span className="title-dot">.</span></h1><p className="lead">Настрой визуальную концепцию и текст макета.</p></div><button className="outline-btn" onClick={() => saveProject("Готово")}><Check size={16}/> Сохранить</button></div>
        <div className="editor-layout">
          <div className="editor-preview-wrap"><div className="canvas-toolbar"><span>{generatedImages.length ? `РЕЗУЛЬТАТЫ AI · ${generatedImages.length}` : "ПРЕДПРОСМОТР · 01"}</span><span>{generatedImages.length ? `${selectedImage + 1} / ${generatedImages.length}` : "100%"}</span></div>
            {generatedImages.length > 0 ? <><div className="result-main"><img src={`data:${generatedImages[selectedImage]?.mimeType || "image/png"};base64,${generatedImages[selectedImage]?.imageBase64}`} alt="Результат генерации Studio Flow"/><button className="result-download" onClick={() => downloadImage(generatedImages[selectedImage], selectedImage)}><Download size={16}/> Скачать</button></div><div className="result-thumbs">{generatedImages.map((item, i) => <button key={item.id} className={selectedImage === i ? "result-thumb selected" : "result-thumb"} onClick={() => setSelectedImage(i)}><img src={`data:${item.mimeType};base64,${item.imageBase64}`} alt={item.label}/><span>{item.label}</span></button>)}</div></> : <><div className="design-canvas" style={{"--accent":accent}}><div className="canvas-kicker">STUDIO FLOW <span>COLLECTION / 2026</span></div><div className="canvas-art"><div className="canvas-sun"></div><div className="canvas-object"><div className="object-neck"/><div className="object-body"/></div><div className="canvas-side-note">A LITTLE<br/>MORE BEAUTY</div></div><div className="canvas-copy"><h2>{headline.split("\n").map((l,i)=><React.Fragment key={i}>{l}{i===0&&<br/>}</React.Fragment>)}</h2><p>{subline}</p></div><div className="canvas-footer"><span>DESIGNED WITH CARE</span><span>01 — 05</span></div></div><div className="canvas-caption"><span><span className="tiny-dot"/> Макет проекта</span><span>Здесь появятся результаты генерации</span></div></>}</div>
          <div className="edit-panel"><div className="edit-panel-title"><div><div className="eyebrow">НАСТРОЙКИ</div><h3>Твой дизайн</h3></div><button className="icon-btn"><Settings2 size={18}/></button></div>
            <label className="field-label">ВИЗУАЛЬНОЕ НАПРАВЛЕНИЕ</label><div className="select-wrap"><select value={styleName} onChange={e=>setStyleName(e.target.value)}><option>Нежный минимализм</option><option>Редакционная эстетика</option><option>Современная классика</option><option>Яркий акцент</option></select><ChevronDown size={16}/></div>
            <label className="field-label">АКЦЕНТНЫЙ ЦВЕТ</label><div className="color-row">{["#c98f91","#b8a7c9","#b8aa8e","#78958a","#6d829a","#252525"].map(c=><button key={c} className={accent===c?"color-swatch chosen":"color-swatch"} style={{background:c}} onClick={()=>setAccent(c)}/>)}</div>
            <label className="field-label" htmlFor="headline">ЗАГОЛОВОК</label><textarea id="headline" className="field textarea short" value={headline} onChange={e=>setHeadline(e.target.value)}/>
            <label className="field-label" htmlFor="subline">ПОДЗАГОЛОВОК</label><input id="subline" className="field" value={subline} onChange={e=>setSubline(e.target.value)}/>
            <button className="outline-btn full" onClick={()=>setToast("Редактирование сохранено локально")}><Check size={16}/> Применить изменения</button>
            <button className="primary-btn full" onClick={exportText}><Download size={17}/> Экспортировать текст</button>
            <label className="field-label" htmlFor="edit-prompt">ДОРАБОТАТЬ ИЗОБРАЖЕНИЕ ЧЕРЕЗ AI</label>
            <textarea id="edit-prompt" className="field textarea short" value={editPrompt} onChange={e => setEditPrompt(e.target.value)} placeholder="Например: замени фон на светлый интерьер, сохрани сам товар без изменений..."/>
            <button className="outline-btn full" onClick={editCurrentImage} disabled={running}><WandSparkles size={16}/> {running ? "Обрабатываем..." : "Применить изменения через AI"}</button>
            <div className="privacy-note"><CircleHelp size={16}/><span>AI-редактирование отправляет выбранный результат обратно в модель как исходное изображение. Текстовые элементы внутри изображения модель может воспроизводить неточно.</span></div>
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
