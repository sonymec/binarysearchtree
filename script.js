'use strict';

(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MIN_VALUE = -999;
  const MAX_VALUE = 999;
  const datasets = {
    balanced: [50, 25, 75, 12, 37, 62, 87],
    skewed: [15, 25, 35, 45, 55, 65],
    classic: [50, 30, 70, 20, 40, 60, 80, 35]
  };
  const complexityInfo = {
    insert: ['Insert', 'O(h)', 'h = height of the tree'],
    search: ['Search', 'O(h)', 'h = height of the tree'],
    delete: ['Delete', 'O(h)', 'h = height of the tree'],
    clear: ['Clear tree', 'O(n)', 'Each node is removed'],
    inorder: ['Inorder traversal', 'O(n)', 'Visits every node once'],
    preorder: ['Preorder traversal', 'O(n)', 'Visits every node once'],
    postorder: ['Postorder traversal', 'O(n)', 'Visits every node once'],
    levelorder: ['Level-order traversal', 'O(n)', 'Visits every node once'],
    dataset: ['Load dataset', 'O(n²)', 'Repeated insertion; worst case'],
    random: ['Random tree', 'O(n²)', 'Repeated insertion; worst case']
  };
  const $ = (selector) => document.querySelector(selector);
  const svg = $('#tree-svg');
  let root = null;
  let nextId = 1;
  let timeline = [];
  let stepIndex = 0;
  let timer = null;
  let toastTimer = null;
  let quizCorrect = 0;
  let quizAnswered = 0;
  let quizCurrent = null;

  function node(value, left = null, right = null, id = nextId++) {
    return { value, left, right, id };
  }

  function cloneTree(tree) {
    if (!tree) return null;
    return node(tree.value, cloneTree(tree.left), cloneTree(tree.right), tree.id);
  }

  function treeValues(tree, output = []) {
    if (!tree) return output;
    output.push(tree.value);
    treeValues(tree.left, output);
    treeValues(tree.right, output);
    return output;
  }

  function treeHeight(tree) {
    return tree ? 1 + Math.max(treeHeight(tree.left), treeHeight(tree.right)) : 0;
  }

  function findNode(tree, id) {
    if (!tree) return null;
    if (tree.id === id) return tree;
    return findNode(tree.left, id) || findNode(tree.right, id);
  }

  function setComplexity(operation) {
    const info = complexityInfo[operation] || complexityInfo.insert;
    $('#complexity-name').textContent = info[0];
    $('#complexity-big-o').textContent = info[1];
    $('#complexity-note').textContent = info[2];
  }

  function showToast(message, isError = false) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.toggle('error', isError);
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
  }

  function makeSvgElement(tag, attributes = {}) {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  function renderTree(tree, state = {}) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const values = treeValues(tree);
    const height = treeHeight(tree);
    $('#node-count').textContent = String(values.length);
    $('#tree-height').textContent = `HEIGHT ${height}`;
    $('#tree-summary').textContent = values.length
      ? `${values.length} ${values.length === 1 ? 'value' : 'values'} · ${height} ${height === 1 ? 'level' : 'levels'}`
      : 'An empty tree is a blank canvas.';

    if (!tree) {
      svg.setAttribute('viewBox', '0 0 760 340');
      svg.setAttribute('width', '760');
      svg.setAttribute('height', '340');
      const empty = makeSvgElement('text', { x: 380, y: 165, 'text-anchor': 'middle', class: 'empty-message' });
      empty.textContent = 'Your tree starts here';
      const hint = makeSvgElement('text', { x: 380, y: 192, 'text-anchor': 'middle', class: 'empty-submessage' });
      hint.textContent = 'Insert a value or load a sample dataset';
      svg.append(empty, hint);
      return;
    }

    const positions = new Map();
    let order = 0;
    function assignPositions(current, depth) {
      if (!current) return;
      assignPositions(current.left, depth + 1);
      positions.set(current.id, { x: 58 + order++ * 76, y: 46 + depth * 76 });
      assignPositions(current.right, depth + 1);
    }
    assignPositions(tree, 0);
    const width = Math.max(760, 116 + values.length * 76);
    const canvasHeight = Math.max(300, 92 + height * 76);
    svg.setAttribute('viewBox', `0 0 ${width} ${canvasHeight}`);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(canvasHeight));

    function drawEdges(current) {
      if (!current) return;
      const from = positions.get(current.id);
      [current.left, current.right].forEach((child) => {
        if (!child) return;
        const to = positions.get(child.id);
        const edge = makeSvgElement('line', {
          x1: from.x, y1: from.y + 17, x2: to.x, y2: to.y - 17,
          class: `tree-edge${(state.pathIds || []).includes(child.id) && (state.pathIds || []).includes(current.id) ? ' path-edge' : ''}`
        });
        svg.appendChild(edge);
        drawEdges(child);
      });
    }
    drawEdges(tree);

    function drawNodes(current) {
      if (!current) return;
      const position = positions.get(current.id);
      const classes = ['tree-node'];
      if (current.id === state.currentId) classes.push('current');
      if (current.id === state.foundId) classes.push('found');
      if ((state.pathIds || []).includes(current.id)) classes.push('path-node');
      const group = makeSvgElement('g', { class: classes.join(' '), transform: `translate(${position.x} ${position.y})` });
      group.appendChild(makeSvgElement('circle', { r: 17 }));
      const label = makeSvgElement('text', { y: 1 });
      label.textContent = String(current.value);
      group.appendChild(label);
      svg.appendChild(group);
      drawNodes(current.left);
      drawNodes(current.right);
    }
    drawNodes(tree);
  }

  function createFrame(tree, message, state = {}) {
    return { tree: cloneTree(tree), message, ...state };
  }

  function updateSequence(frame) {
    const container = $('#sequence-values');
    if (!frame.sequence) {
      container.innerHTML = '<span class="sequence-placeholder">Your visited values will appear here</span>';
      $('#sequence-kind').textContent = 'WAITING FOR TRAVERSAL';
      return;
    }
    $('#sequence-kind').textContent = frame.sequenceKind || 'TRAVERSAL';
    container.replaceChildren();
    frame.sequence.forEach((value, index) => {
      const chip = document.createElement('span');
      chip.className = `sequence-chip${index === frame.sequence.length - 1 ? ' active' : ''}`;
      chip.textContent = String(value);
      container.appendChild(chip);
    });
    if (frame.sequence.length === 0) {
      const placeholder = document.createElement('span');
      placeholder.className = 'sequence-placeholder';
      placeholder.textContent = 'This tree has no values to visit';
      container.appendChild(placeholder);
    }
  }

  function renderFrame(index) {
    if (!timeline.length) return;
    stepIndex = Math.max(0, Math.min(index, timeline.length - 1));
    const frame = timeline[stepIndex];
    root = cloneTree(frame.tree);
    renderTree(root, frame);
    $('#explanation').innerHTML = frame.message;
    $('#step-counter').innerHTML = `STEP ${stepIndex + 1} <span>/</span> ${timeline.length}`;
    $('#timeline-progress').style.width = `${timeline.length < 2 ? 100 : (stepIndex / (timeline.length - 1)) * 100}%`;
    $('#previous-button').disabled = stepIndex === 0;
    $('#next-button').disabled = stepIndex >= timeline.length - 1;
    $('#reset-button').disabled = stepIndex === 0;
    updateSequence(frame);
    if (stepIndex === timeline.length - 1) pausePlayback();
  }

  function pausePlayback() {
    window.clearInterval(timer);
    timer = null;
    $('#play-label').textContent = 'Play';
    $('#play-icon').textContent = '▶';
  }

  function playPlayback() {
    if (!timeline.length || timer) return;
    if (stepIndex >= timeline.length - 1) renderFrame(0);
    $('#play-label').textContent = 'Pause';
    $('#play-icon').textContent = 'Ⅱ';
    timer = window.setInterval(() => {
      if (stepIndex >= timeline.length - 1) {
        pausePlayback();
        return;
      }
      renderFrame(stepIndex + 1);
    }, Number($('#speed-select').value));
  }

  function startTimeline(frames, operation) {
    pausePlayback();
    timeline = frames.length ? frames : [createFrame(root, 'No steps were needed.')];
    stepIndex = 0;
    setComplexity(operation);
    renderFrame(0);
  }

  function finishPreviousTimeline() {
    if (timeline.length && stepIndex < timeline.length - 1) renderFrame(timeline.length - 1);
    pausePlayback();
  }

  function validateInput() {
    const input = $('#value-input');
    const raw = input.value.trim();
    const value = Number(raw);
    if (raw === '' || !Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
      showToast('Enter a whole number from −999 to 999.', true);
      input.focus();
      return null;
    }
    return value;
  }

  function insertionPlan(value) {
    const work = cloneTree(root);
    const frames = [];
    const pathIds = [];
    let parent = null;
    let current = work;
    while (current) {
      pathIds.push(current.id);
      if (value === current.value) {
        frames.push(createFrame(work, `<strong>${value}</strong> already exists. Duplicate values are not allowed.`, { currentId: current.id, pathIds: [...pathIds] }));
        return frames;
      }
      const direction = value < current.value ? 'left' : 'right';
      const comparison = value < current.value ? 'smaller' : 'larger';
      frames.push(createFrame(work, `<strong>${value}</strong> is ${comparison} than <strong>${current.value}</strong>, so move ${direction}.`, { currentId: current.id, pathIds: [...pathIds] }));
      parent = current;
      current = current[direction];
    }
    const inserted = node(value);
    if (!parent) {
      frames.push(createFrame(inserted, `The tree was empty. <strong>${value}</strong> becomes the root.` , { foundId: inserted.id }));
    } else {
      const side = value < parent.value ? 'left' : 'right';
      parent[side] = inserted;
      frames.push(createFrame(work, `Insert <strong>${value}</strong> as the ${side} child of <strong>${parent.value}</strong>.`, { foundId: inserted.id, pathIds: [...pathIds] }));
    }
    return frames;
  }

  function searchPlan(value) {
    const frames = [];
    const pathIds = [];
    let current = cloneTree(root);
    while (current) {
      pathIds.push(current.id);
      if (value === current.value) {
        frames.push(createFrame(root, `Found <strong>${value}</strong>. The search followed ${pathIds.length} ${pathIds.length === 1 ? 'comparison' : 'comparisons'}.`, {
          currentId: current.id, foundId: current.id, pathIds: [...pathIds]
        }));
        return frames;
      }
      const direction = value < current.value ? 'left' : 'right';
      const comparison = value < current.value ? 'smaller' : 'larger';
      frames.push(createFrame(root, `<strong>${value}</strong> is ${comparison} than <strong>${current.value}</strong>; search the ${direction} subtree.`, {
        currentId: current.id, pathIds: [...pathIds]
      }));
      current = current[direction];
    }
    frames.push(createFrame(root, `<strong>${value}</strong> is not in this tree. The search reached an empty link.`, { pathIds: [...pathIds] }));
    return frames;
  }

  function deletePlan(value) {
    const work = cloneTree(root);
    const frames = [];
    const pathIds = [];
    let parent = null;
    let current = work;
    let side = null;
    while (current && current.value !== value) {
      pathIds.push(current.id);
      const direction = value < current.value ? 'left' : 'right';
      const comparison = value < current.value ? 'smaller' : 'larger';
      frames.push(createFrame(work, `<strong>${value}</strong> is ${comparison} than <strong>${current.value}</strong>; continue ${direction}.`, {
        currentId: current.id, pathIds: [...pathIds]
      }));
      parent = current;
      side = direction;
      current = current[direction];
    }
    if (!current) {
      frames.push(createFrame(work, `<strong>${value}</strong> is not in this tree, so nothing was removed.`, { pathIds: [...pathIds] }));
      return frames;
    }
    pathIds.push(current.id);
    let resultTree = work;
    if (!current.left && !current.right) {
      if (!parent) resultTree = null;
      else parent[side] = null;
      frames.push(createFrame(resultTree, `<strong>${value}</strong> is a leaf (case 1). Remove it; there are no children to reconnect.`, { pathIds: [...pathIds] }));
    } else if (!current.left || !current.right) {
      const child = current.left || current.right;
      if (!parent) resultTree = child;
      else parent[side] = child;
      frames.push(createFrame(resultTree, `<strong>${value}</strong> has one child (case 2). Link its parent directly to <strong>${child.value}</strong>.`, { pathIds: [...pathIds], foundId: child.id }));
    } else {
      frames.push(createFrame(work, `<strong>${value}</strong> has two children (case 3). Find its inorder successor: the smallest value in its right subtree.`, {
        currentId: current.id, pathIds: [...pathIds]
      }));
      let successorParent = current;
      let successor = current.right;
      while (successor.left) {
        frames.push(createFrame(work, `Successor candidate <strong>${successor.value}</strong> has a left child; go left to find the next-smallest value.`, {
          currentId: successor.id, pathIds: [...pathIds, successor.id]
        }));
        successorParent = successor;
        successor = successor.left;
      }
      const successorValue = successor.value;
      current.value = successorValue;
      if (successorParent === current) successorParent.right = successor.right;
      else successorParent.left = successor.right;
      frames.push(createFrame(work, `Replace <strong>${value}</strong> with its inorder successor <strong>${successorValue}</strong>, then remove the successor's old node.`, {
        foundId: current.id, pathIds: [...pathIds]
      }));
    }
    return frames;
  }

  function traversalPlan(kind) {
    const frames = [];
    const sequence = [];
    const work = cloneTree(root);
    const labels = { inorder: 'Inorder', preorder: 'Preorder', postorder: 'Postorder', levelorder: 'Level-order' };
    const label = labels[kind];
    function visit(current) {
      if (!current) return;
      if (kind === 'preorder') addVisit(current);
      visit(current.left);
      if (kind === 'inorder') addVisit(current);
      visit(current.right);
      if (kind === 'postorder') addVisit(current);
    }
    function addVisit(current) {
      sequence.push(current.value);
      frames.push(createFrame(work, `${label}: visit <strong>${current.value}</strong>.${kind === 'inorder' ? ' Left subtree, node, then right subtree keeps values sorted.' : ''}`, {
        currentId: current.id, sequence: [...sequence], sequenceKind: `${label.toUpperCase()} · ${sequence.length}/${treeValues(work).length}`
      }));
    }
    if (kind === 'levelorder') {
      const queue = work ? [work] : [];
      while (queue.length) {
        const current = queue.shift();
        addVisit(current);
        if (current.left) queue.push(current.left);
        if (current.right) queue.push(current.right);
      }
    } else {
      visit(work);
    }
    if (!frames.length) frames.push(createFrame(work, 'The tree is empty, so there are no nodes to visit.', { sequence: [], sequenceKind: `${label.toUpperCase()} · 0/0` }));
    return frames;
  }

  function setTreeImmediately(tree, operation, message) {
    pausePlayback();
    timeline = [createFrame(tree, message)];
    stepIndex = 0;
    root = cloneTree(tree);
    setComplexity(operation);
    renderTree(root);
    $('#explanation').innerHTML = message;
    $('#step-counter').innerHTML = 'STEP 1 <span>/</span> 1';
    $('#timeline-progress').style.width = '100%';
    $('#previous-button').disabled = true;
    $('#next-button').disabled = true;
    $('#reset-button').disabled = true;
    updateSequence({});
  }

  function loadValues(values, operation, message) {
    let tree = null;
    values.forEach((value) => {
      let cursor = tree;
      if (!cursor) {
        tree = node(value);
        return;
      }
      while (true) {
        if (value === cursor.value) break;
        const side = value < cursor.value ? 'left' : 'right';
        if (!cursor[side]) {
          cursor[side] = node(value);
          break;
        }
        cursor = cursor[side];
      }
    });
    setTreeImmediately(tree, operation, message);
  }

  function handleValueOperation(operation) {
    const value = validateInput();
    if (value === null) return;
    finishPreviousTimeline();
    const plan = operation === 'insert' ? insertionPlan(value) : operation === 'search' ? searchPlan(value) : deletePlan(value);
    startTimeline(plan, operation);
    $('#value-input').value = '';
  }

  $('#operation-form').addEventListener('submit', (event) => {
    event.preventDefault();
    handleValueOperation('insert');
  });
  document.querySelectorAll('[data-operation]').forEach((button) => {
    button.addEventListener('click', () => handleValueOperation(button.dataset.operation));
  });
  document.querySelectorAll('[data-traversal]').forEach((button) => {
    button.addEventListener('click', () => {
      finishPreviousTimeline();
      const kind = button.dataset.traversal;
      startTimeline(traversalPlan(kind), kind);
    });
  });
  $('#clear-button').addEventListener('click', () => {
    finishPreviousTimeline();
    const frames = [];
    let work = cloneTree(root);
    if (!work) {
      frames.push(createFrame(null, 'The tree is already empty.'));
    } else {
      const values = treeValues(work);
      values.forEach((value) => {
        const result = deletePlanFrom(work, value);
        work = result;
        frames.push(createFrame(work, `Clear tree: remove <strong>${value}</strong>.`));
      });
    }
    startTimeline(frames, 'clear');
  });

  function deletePlanFrom(tree, value) {
    if (!tree) return null;
    if (value < tree.value) tree.left = deletePlanFrom(tree.left, value);
    else if (value > tree.value) tree.right = deletePlanFrom(tree.right, value);
    else if (!tree.left) return tree.right;
    else if (!tree.right) return tree.left;
    else {
      let successor = tree.right;
      while (successor.left) successor = successor.left;
      tree.value = successor.value;
      tree.right = deletePlanFrom(tree.right, successor.value);
    }
    return tree;
  }

  $('#load-dataset').addEventListener('click', () => {
    finishPreviousTimeline();
    const name = $('#dataset-select').value;
    loadValues(datasets[name], 'dataset', `Loaded the <strong>${name}</strong> sample. Compare its shape with a balanced or skewed tree.`);
  });
  $('#random-button').addEventListener('click', () => {
    finishPreviousTimeline();
    const count = 7 + Math.floor(Math.random() * 4);
    const numbers = new Set();
    while (numbers.size < count) numbers.add(Math.floor(Math.random() * 99) - 49);
    const values = [...numbers];
    for (let index = values.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [values[index], values[swapIndex]] = [values[swapIndex], values[index]];
    }
    loadValues(values, 'random', `Generated a random tree with <strong>${count}</strong> unique values. Try searching or traversing it.`);
  });
  $('#previous-button').addEventListener('click', () => { pausePlayback(); renderFrame(stepIndex - 1); });
  $('#next-button').addEventListener('click', () => { pausePlayback(); renderFrame(stepIndex + 1); });
  $('#reset-button').addEventListener('click', () => { pausePlayback(); renderFrame(0); });
  $('#play-button').addEventListener('click', () => timer ? pausePlayback() : playPlayback());
  $('#speed-select').addEventListener('change', () => {
    if (timer) { pausePlayback(); playPlayback(); }
  });

  const quizQuestions = [
    { question: 'Where do values smaller than a node belong?', options: ['In its left subtree', 'In its right subtree', 'At the root only'], answer: 0, explanation: 'A BST places smaller values in the left subtree.' },
    { question: 'Which traversal visits left, node, then right?', options: ['Preorder', 'Inorder', 'Level-order'], answer: 1, explanation: 'Inorder traversal visits left subtree, node, then right subtree.' },
    { question: 'What is the time complexity of searching a balanced BST?', options: ['O(n²)', 'O(n)', 'O(log n)'], answer: 2, explanation: 'A balanced BST has logarithmic height, so search takes O(log n).' },
    { question: 'How do you delete a node with two children?', options: ['Always remove the root', 'Replace it with its inorder successor', 'Delete both children first'], answer: 1, explanation: 'The inorder successor preserves the BST ordering after replacement.' },
    { question: 'What is the worst-case search time in a skewed BST?', options: ['O(1)', 'O(log n)', 'O(n)'], answer: 2, explanation: 'A skewed BST can have height n, making search O(n).' }
  ];

  function showQuizQuestion() {
    quizCurrent = quizQuestions[Math.floor(Math.random() * quizQuestions.length)];
    $('#quiz-question').textContent = quizCurrent.question;
    $('#quiz-feedback').textContent = '';
    const options = $('#quiz-options');
    options.replaceChildren();
    quizCurrent.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      button.textContent = option;
      button.addEventListener('click', () => answerQuiz(index, button));
      options.appendChild(button);
    });
  }

  function answerQuiz(index, chosenButton) {
    if (!quizCurrent || chosenButton.disabled) return;
    quizAnswered += 1;
    const isCorrect = index === quizCurrent.answer;
    if (isCorrect) quizCorrect += 1;
    [...$('#quiz-options').children].forEach((button, optionIndex) => {
      button.disabled = true;
      if (optionIndex === quizCurrent.answer) button.classList.add('correct');
      else if (optionIndex === index) button.classList.add('incorrect');
    });
    $('#quiz-feedback').textContent = `${isCorrect ? 'Correct!' : 'Not quite.'} ${quizCurrent.explanation} Click Quiz mode for another question.`;
    $('#quiz-score').textContent = `SCORE ${quizCorrect} / ${quizAnswered}`;
  }

  $('#quiz-toggle').addEventListener('click', () => {
    const panel = $('#quiz-panel');
    const showing = panel.hidden;
    panel.hidden = !showing;
    $('#quiz-toggle').setAttribute('aria-expanded', String(showing));
    if (showing) {
      showQuizQuestion();
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  renderTree(root);
  $('#previous-button').disabled = true;
  $('#next-button').disabled = true;
  $('#reset-button').disabled = true;
})();
