// Utilidades
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const STORAGE_KEY = 'portfolios.v1';
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const nowISO = () => new Date().toISOString();

const Toast = {
    el: $('#toast'),
    show(msg, ms = 1800) { this.el.textContent = msg; this.el.style.display = 'inline-flex'; clearTimeout(this._t); this._t = setTimeout(() => this.el.style.display = 'none', ms); }
};

// Estado
let state = {
    items: [],
    editingId: null,
    filterText: '',
    filterTag: '',
    sort: 'updated_desc',
};

// Persistência
function load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        try { state.items = JSON.parse(raw); }
        catch { state.items = []; }
    }
    if (!state.items?.length) seed();
    render();
}

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
}

function seed() {
    state.items = [
        { id: uid(), name: 'Programador', role: 'Desenvolvedor Front-End', desc: 'Um exemplo/homenagem a todos os profissionais que chamo hoje de amigos!', website: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRYjtN6fmhDLR1MARj573J2t2aLZ9P8bruh7A&s', github: '', tags: ['UX', 'Figma', 'Pesquisa'], createdAt: nowISO(), updatedAt: nowISO() },
        { id: uid(), name: 'Davi Lucciola', role: 'Desenvolvedor Full‑Stack', desc: 'Um mentor, um irmão, uma inspiração. Sem sombra de dúvidas o melhor padrinho que minha filha poderia ter!', website: '', github: 'https://github.com/davi-lucciola/', tags: ['Node', 'TS', 'React'], createdAt: nowISO(), updatedAt: nowISO() },
        { id: uid(), name: 'Marcos Paulo', role: 'Desenvolvedor Full‑Stack', desc: 'Um excelente monitor e amigo, com uma dedicação e inteligência impressionate!', website: '', github: 'https://github.com/DevWizardMarcos', tags: ['QA', 'Automação', 'Playwright'], createdAt: nowISO(), updatedAt: nowISO() },
    ];
    save();
}

// Renderização
function render() {
    const cards = $('#cards');
    const empty = $('#empty');

    // Popular filtro de tags
    const allTags = [...new Set(state.items.flatMap(i => i.tags || []))].sort((a, b) => a.localeCompare(b, 'pt'));
    const tagFilter = $('#tagFilter');
    const prev = tagFilter.value;
    tagFilter.innerHTML = '<option value="">Todas as tags</option>' + allTags.map(t => `<option value="${t}">${t}</option>`).join('');
    if ([...tagFilter.options].some(o => o.value === prev)) tagFilter.value = prev;

    // Filtrar
    const text = state.filterText.trim().toLowerCase();
    let items = state.items.filter(i => {
        const hitText = !text || [i.name, i.role, i.desc, ...(i.tags || [])].some(v => String(v).toLowerCase().includes(text));
        const hitTag = !state.filterTag || (i.tags || []).includes(state.filterTag);
        return hitText && hitTag;
    });

    // Ordenar
    items.sort((a, b) => {
        const byNameAsc = a.name.localeCompare(b.name, 'pt');
        switch (state.sort) {
            case 'name_asc': return byNameAsc;
            case 'name_desc': return -byNameAsc;
            case 'created_asc': return new Date(a.createdAt) - new Date(b.createdAt);
            case 'updated_desc':
            default: return new Date(b.updatedAt) - new Date(a.updatedAt);
        }
    });

    // Montar HTML
    if (!items.length) {
        cards.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';

    cards.innerHTML = items.map(i => Card(i)).join('');

    // Wire de botões por card
    $$('.card .edit').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.id)));
    $$('.card .del').forEach(btn => btn.addEventListener('click', () => remove(btn.dataset.id)));
}

function Card(i) {
    const tagHtml = (i.tags || []).map(t => `<span class="tag">${t}</span>`).join(' ');
    const links = [
        i.website ? `<a class="link" href="${i.website}" target="_blank" rel="noopener">Website ↗</a>` : '',
        i.github ? `<a class="link" href="${i.github}" target="_blank" rel="noopener">GitHub ↗</a>` : ''
    ].filter(Boolean).join('');
    const updated = new Date(i.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `
      <article class="card" aria-label="Portfólio de ${i.name}">
        <div class="ctrls">
          <button class="btn icon edit" title="Editar" data-id="${i.id}">✎</button>
          <button class="btn icon del" title="Excluir" data-id="${i.id}">🗑</button>
        </div>
        <div class="chip">Atualizado: ${updated}</div>
        <div class="name">${i.name}</div>
        <div class="role">${i.role || '—'}</div>
        <div class="desc">${i.desc || ''}</div>
        <div class="links">${links}</div>
        <div class="tags">${tagHtml}</div>
      </article>`;
}

// CRUD
function openModal(id = null) {
    state.editingId = id;
    const item = state.items.find(x => x.id === id) || { name: '', role: '', desc: '', tags: [], website: '', github: '' };
    $('#modalTitle').textContent = id ? 'Editar portfólio' : 'Novo portfólio';
    $('#name').value = item.name || '';
    $('#role').value = item.role || '';
    $('#website').value = item.website || '';
    $('#github').value = item.github || '';
    $('#tags').value = (item.tags || []).join(', ');
    $('#desc').value = item.desc || '';
    $('#deleteBtn').style.display = id ? 'inline-flex' : 'none';
    $('#modal').showModal();
}

function closeModal() { $('#modal').close(); }

function remove(id) {
    if (!confirm('Excluir este portfólio?')) return;
    state.items = state.items.filter(i => i.id !== id);
    save(); render(); Toast.show('Portfólio excluído');
}

function saveFromForm() {
    const name = $('#name').value.trim();
    if (!name) { Toast.show('Informe um nome.'); return; }
    const role = $('#role').value.trim();
    const website = $('#website').value.trim();
    const github = $('#github').value.trim();
    const tags = $('#tags').value.split(',').map(x => x.trim()).filter(Boolean);
    const desc = $('#desc').value.trim();

    const isEdit = Boolean(state.editingId);
    if (isEdit) {
        const idx = state.items.findIndex(i => i.id === state.editingId);
        if (idx >= 0) {
            state.items[idx] = { ...state.items[idx], name, role, website, github, tags, desc, updatedAt: nowISO() };
        }
    } else {
        state.items.unshift({ id: uid(), name, role, website, github, tags, desc, createdAt: nowISO(), updatedAt: nowISO() });
    }
    save(); render(); closeModal(); Toast.show(isEdit ? 'Alterações salvas' : 'Portfólio adicionado');
}

// Exportar / Importar
function exportJSON() {
    const data = JSON.stringify(state.items, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'portfolios.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importJSONFile(file) {
    try {
        const text = await file.text();
        const arr = JSON.parse(text);
        if (!Array.isArray(arr)) throw new Error('Formato inválido');
        // Normalizar objetos
        const norm = arr.map(x => ({
            id: x.id || uid(),
            name: String(x.name || '').trim(),
            role: String(x.role || '').trim(),
            desc: String(x.desc || x.description || '').trim(),
            website: String(x.website || '').trim(),
            github: String(x.github || '').trim(),
            tags: Array.isArray(x.tags) ? x.tags : String(x.tags || '').split(',').map(s => s.trim()).filter(Boolean),
            createdAt: x.createdAt || nowISO(),
            updatedAt: nowISO(),
        })).filter(x => x.name);
        if (!norm.length) throw new Error('Nenhum registro válido');
        state.items = mergeById(state.items, norm);
        save(); render(); Toast.show('Importação concluída');
    } catch (e) {
        console.error(e); Toast.show('Falha ao importar: ' + e.message);
    }
}

function mergeById(oldArr, newArr) {
    const map = new Map(oldArr.map(i => [i.id, i]));
    for (const n of newArr) { map.set(n.id, n); }
    return Array.from(map.values());
}

// Eventos UI
$('#addBtn').addEventListener('click', () => openModal());
$('#saveBtn').addEventListener('click', saveFromForm);
$('#closeModal').addEventListener('click', closeModal);
$('#deleteBtn').addEventListener('click', () => { if (state.editingId) remove(state.editingId), closeModal(); });

$('#search').addEventListener('input', e => { state.filterText = e.target.value; render(); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
$('#tagFilter').addEventListener('change', e => { state.filterTag = e.target.value; render(); });

$('#exportBtn').addEventListener('click', exportJSON);
$('#importInput').addEventListener('change', e => {
    const f = e.target.files?.[0]; if (f) importJSONFile(f); e.target.value = '';
});

// Drag & drop para importar
window.addEventListener('dragover', e => { e.preventDefault(); });
window.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer?.files?.[0]; if (f) importJSONFile(f);
});

// Acessibilidade extra: fechar modal com ESC
window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').open) closeModal(); });

// Kickstart
load();

// Teste de integração com Backend
async function testarBackend() {
    try {
        const resp = await fetch("/api/teste");
        const data = await resp.json();
        Toast.show("Backend disse: " + data.message);
    } catch (e) {
        console.error(e);
        Toast.show("Falha ao conectar ao Backend");
    }
}

// Conectar o botão ao teste
$('#backendBtn').addEventListener('click', testarBackend);