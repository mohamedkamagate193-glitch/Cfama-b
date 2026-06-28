(function(){
  const STORAGE_KEY = 'todos-v1';
  const tasksEl = document.getElementById('tasks');
  const newForm = document.getElementById('newForm');
  const newTaskInput = document.getElementById('newTask');
  const countEl = document.getElementById('count');
  const filters = document.querySelectorAll('[data-filter]');
  const clearBtn = document.getElementById('clearCompleted');

  let tasks = []; // { id, text, completed, createdAt }

  // Utilities
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
    } catch(e){
      tasks = [];
    }
  };

  // Rendering
  let currentFilter = 'all';
  function render(){
    tasksEl.innerHTML = '';
    const toShow = tasks.filter(t => {
      if(currentFilter === 'active') return !t.completed;
      if(currentFilter === 'completed') return t.completed;
      return true;
    });

    if(toShow.length === 0){
      const empty = document.createElement('li');
      empty.className = 'task';
      empty.style.justifyContent = 'center';
      empty.style.color = 'var(--muted)';
      empty.style.padding = '18px';
      empty.textContent = 'Aucune tâche';
      tasksEl.appendChild(empty);
    } else {
      for(const t of toShow){
        const li = document.createElement('li');
        li.className = 'task' + (t.completed ? ' completed' : '');
        li.dataset.id = t.id;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = !!t.completed;
        checkbox.setAttribute('aria-label', 'Marquer comme terminée');

        const label = document.createElement('div');
        label.className = 'label';
        label.textContent = t.text;
        label.title = 'Double-cliquer pour éditer';
        label.tabIndex = 0;

        const actions = document.createElement('div');
        actions.className = 'actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn';
        editBtn.title = 'Éditer';
        editBtn.innerHTML = '✏️';
        editBtn.setAttribute('aria-label', 'Éditer la tâche');

        const delBtn = document.createElement('button');
        delBtn.className = 'icon-btn';
        delBtn.title = 'Supprimer';
        delBtn.innerHTML = '🗑️';
        delBtn.setAttribute('aria-label', 'Supprimer la tâche');

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);

        li.appendChild(checkbox);
        li.appendChild(label);
        li.appendChild(actions);

        tasksEl.appendChild(li);
      }
    }

    const remaining = tasks.filter(t => !t.completed).length;
    countEl.textContent = remaining;
  }

  // CRUD
  function addTask(text){
    const trimmed = text.trim();
    if(!trimmed) return;
    tasks.unshift({ id: uid(), text: trimmed, completed: false, createdAt: Date.now() });
    save();
    render();
  }

  function removeTask(id){
    tasks = tasks.filter(t => t.id !== id);
    save(); render();
  }

  function toggleTask(id){
    const t = tasks.find(x => x.id === id);
    if(t) t.completed = !t.completed;
    save(); render();
  }

  function updateTaskText(id, newText){
    const trimmed = newText.trim();
    if(!trimmed){
      // if user clears text, we delete the task
      removeTask(id);
      return;
    }
    const t = tasks.find(x => x.id === id);
    if(t) t.text = trimmed;
    save(); render();
  }

  function clearCompleted(){
    tasks = tasks.filter(t => !t.completed);
    save(); render();
  }

  // Events
  newForm.addEventListener('submit', e => {
    e.preventDefault();
    addTask(newTaskInput.value);
    newTaskInput.value = '';
    newTaskInput.focus();
  });

  // Delegation for list actions
  tasksEl.addEventListener('click', e => {
    const li = e.target.closest('li.task');
    if(!li) return;
    const id = li.dataset.id;
    if(e.target.matches('input[type="checkbox"]')){
      toggleTask(id);
      return;
    }
    if(e.target.closest('.icon-btn')){
      const btn = e.target.closest('.icon-btn');
      if(btn.title === 'Supprimer'){
        removeTask(id);
        return;
      }
      if(btn.title === 'Éditer'){
        startEdit(li, id);
        return;
      }
    }
  });

  // Double-click or Enter on label to edit
  tasksEl.addEventListener('dblclick', e => {
    const li = e.target.closest('li.task');
    if(!li) return;
    const id = li.dataset.id;
    startEdit(li, id);
  });

  // keyboard: Enter on focused label to edit
  tasksEl.addEventListener('keydown', e => {
    if(e.key === 'Enter' && e.target.classList.contains('label')){
      const li = e.target.closest('li.task');
      const id = li.dataset.id;
      startEdit(li, id);
    }
  });

  function startEdit(li, id){
    const t = tasks.find(x => x.id === id);
    if(!t) return;
    // replace label with an input
    const label = li.querySelector('.label');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.value = t.text;
    input.setAttribute('aria-label', 'Édition tâche');
    li.replaceChild(input, label);
    input.focus();
    // place cursor at end
    input.selectionStart = input.selectionEnd = input.value.length;

    function finish(saveChanges){
      if(saveChanges) updateTaskText(id, input.value);
      else render();
      cleanup();
    }
    function cleanup(){
      input.removeEventListener('blur', onBlur);
      input.removeEventListener('keydown', onKeyDown);
    }
    function onBlur(){ finish(true); }
    function onKeyDown(ev){
      if(ev.key === 'Enter'){ finish(true); }
      if(ev.key === 'Escape'){ finish(false); }
    }
    input.addEventListener('blur', onBlur);
    input.addEventListener('keydown', onKeyDown);
  }

  // Filters
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.remove('active'));
    filters.forEach(b => b.setAttribute('aria-selected','false'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected','true');
    currentFilter = btn.dataset.filter;
    render();
  }));

  clearBtn.addEventListener('click', () => {
    clearCompleted();
  });

  // Initialize
  load();
  render();

  // Expose for dev console (optional)
  window.__todo = {
    getAll: () => tasks.slice(),
    clearAll: () => { tasks = []; save(); render(); }
  };
})();
