'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const menu = $('.menu');
function toggleMenu(open) {
  $('#nav').classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
}
menu.onclick = () => toggleMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => { if(e.key === 'Escape') toggleMenu(false); });
const links = $$('#nav a');
function trackSection() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight-3;
  const active = end ? links.at(-1) : links.filter(l => $(l.hash).getBoundingClientRect().top <= 130).pop() || links[0];
  if (!active.hasAttribute('aria-current')) {
    links.forEach(l => l.removeAttribute('aria-current'));
    active.setAttribute('aria-current','location');
  }
}
window.addEventListener('scroll',trackSection,{passive:true});
trackSection();

// The four sign positions within each regional group in the paper's example figure.
const regions = ['China','Germany','Iran','India','Turkey','Belgium','Russia','United States'];
const types = ['Stop','Parking restrictions','Passing restrictions','Pedestrian restrictions'];
const centers = [
  [[233,287],[555,287],[871,286],[1180,285],[232,637],[553,637],[870,637],[1174,637]],
  [[232,134],[554,134],[871,132],[1178,132],[234,483],[553,483],[871,480],[1179,482]],
  [[90,134],[413,134],[732,133],[1044,134],[92,485],[411,483],[727,484],[1040,482]],
  [[90,286],[413,286],[732,286],[1045,272],[93,634],[411,635],[726,635],[1039,635]]
];
let type = 0;
function samples(step) {
  type = (type+step+types.length)%types.length;
  $('#examples').innerHTML = centers[type].map(([x,y],i) => {
    const position = (x-71.5)/1127*100+'% '+(y-71.5)/2454*100+'%';
    return '<div><div class="crop" style="background-position:'+position+'"></div>'+regions[i]+'</div>';
  }).join('');
  $('#sample-type').textContent = types[type]+' · '+(type+1)+' / 4';
}
$('#prev-type').onclick = () => samples(-1);
$('#next-type').onclick = () => samples(1);
samples(0);

// Rearrange the paper's original panels on narrow screens, without resampling the data.
// Columns are measured in pixels of the source PNG. Keep the main image as the fallback.
const layouts = {
  distribution: [[0,0,826,516],[800,0,617,516],[1417,0,717,516]],
  workflow: [[0,0,1250,1026],[1286,0,978,1026],[2299,0,1372,1026],[3706,0,917,1026]],
  architecture: [[0,0,2787,1800],[2787,0,2863,1800],[0,1800,5650,1193]],
  projections: [0,686].flatMap(y => Array.from({length:6},(_,i)=>[645*i,y,642,y?692:686])),
  activation: [[0,0,167,887],[172,0,688,887],[0,0,167,887],[865,0,688,887],[0,0,167,887],[1559,0,516,887]]
};
function panelFromImage(source,x,y,w,h) {
  const width = Number(source.getAttribute('width'));
  const height = Number(source.getAttribute('height'));
  const panel = document.createElement('span');
  panel.style.setProperty('--ratio', w+' / '+h);
  panel.style.setProperty('--size', width/w*100+'%');
  panel.style.setProperty('--left', -x/width*100+'%');
  panel.style.setProperty('--top', -y/height*100+'%');
  const image = source.cloneNode();
  image.alt = '';
  panel.append(image);
  return panel;
}
function arrangePanels(figure, slices) {
  const source = figure.querySelector('img');
  const group = document.createElement('span');
  group.className = 'panels';
  group.setAttribute('aria-hidden','true');
  for (const [x,y,w,h] of slices) {
    const panel = panelFromImage(source,x,y,w,h);
    group.append(panel);
  }
  source.after(group);
  figure.classList.add('reflow');
}

const smallScreen = matchMedia('(max-width:760px)');
function prepareFigures() {
  if (!smallScreen.matches) return;
  for (const [kind,slices] of Object.entries(layouts)) {
    const figure = $('.plate.'+kind);
    if (figure && !figure.classList.contains('reflow')) arrangePanels(figure,slices);
  }
}
prepareFigures();
smallScreen.addEventListener('change',prepareFigures);

for (const plate of $$('.plate')) {
  const link = plate.querySelector('a');
  const action = document.createElement('a');
  action.href = link.href;
  action.innerHTML = '<i class="fas fa-expand" aria-hidden="true"></i> Enlarge';
  action.setAttribute('aria-label',link.getAttribute('aria-label'));
  action.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    link.click();
  };
  plate.querySelector('figcaption').append(action);
}

const viewer = $('#viewer');
const fullImage = $('#viewer img');
$$('[data-figure]').forEach(link => {
  link.onclick = e => {
    if(e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const name = link.querySelector('img')?.alt || link.textContent.trim();
    $('#caption').textContent = name;
    $('#original').href = link.href;
    fullImage.src = link.href;
    fullImage.alt = name;
    viewer.showModal();
    viewer.scrollTo(0,0);
  };
});
fullImage.onclick = event => {
  const bounds = fullImage.getBoundingClientRect();
  const x = (event.clientX-bounds.left)/bounds.width;
  const y = (event.clientY-bounds.top)/bounds.height;
  if (viewer.classList.toggle('zoomed')) {
    viewer.scrollTo(x*fullImage.offsetWidth-viewer.clientWidth/2, y*fullImage.offsetHeight-viewer.clientHeight/2);
  } else viewer.scrollTo(0,0);
};
viewer.onclose = () => {
  viewer.classList.remove('zoomed','curve-view');
  viewer.querySelector('.focused-pair')?.remove();
};
$('#viewer button').onclick = () => viewer.close();
viewer.onclick = e => { if (e.target === viewer) viewer.close(); };


// The supplement lists the same 23 models as the benchmark, down three columns.
// Keep each loss/accuracy pair together and use the model name as a live caption.
function groupCurves() {
  const source = $('.curves img');
  const columns = [[0,941],[955,965],[1931,951]];
  const plotTop = [57,458,862,1265,1668,2073,2475,2878];
  const plotEnd = [398,799,1202,1605,2008,2410,2813,3211];
  const families = $$('.training-layout .guide dd');
  study.models.forEach(({name},i) => {
    const row = i%8;
    const [x,w] = columns[Math.floor(i/8)];
    const y = plotTop[row];
    const h = plotEnd[row]-y;
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'curve';
    thumb.setAttribute('aria-label','Enlarge training curves for '+name);
    thumb.textContent = name;
    thumb.append(panelFromImage(source,x,y,w,h));
    thumb.onclick = () => {
      $('.curves [data-figure]').click();
      $('#caption').textContent = name+' · Training loss and validation accuracy';
      const pair = panelFromImage(source,x,y,w,h);
      pair.className = 'focused-pair';
      pair.querySelector('img').loading = 'eager';
      viewer.append(pair);
      viewer.classList.add('curve-view');
    };
    const family = families[i<11 ? 0 : i<17 ? 1 : 2];
    let grid = family.querySelector('.curve-grid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'curve-grid';
      family.append(grid);
    }
    grid.append(thumb);
  });
  $('.curves').classList.add('grouped');
}
groupCurves();

// Table rows store percentage scores, except for the efficiency experiment.
const metrics = ['Accuracy','Precision','Recall','F1'];
const targets = ['TT100K','GTSRB','PTSD','TurkeyTS','PolishTS','BelgiumTS','RTSD','MTSD','DFG','ARTS'];
const variants = ['Class name','Class + scenario','Class + rules','Class + both'];
const experiments = {
  overall: {text:'All 23 models use the same 233,611 test samples. DINOv3 leads in accuracy, recall and F1. SigLIP2 has the highest precision.'},
  transfer: {text:'Each target is held out during fine-tuning. Regional targets also exclude other images from the same region. For the global MTSD dataset, we exclude the entire source.',labels:['Weighted avg.',...targets]},
  rare40: {text:'These nested subsets group categories by their number of test images. CLIP has the highest accuracy and recall at both thresholds. SigLIP2 leads in precision.',choices:['Fewer than 40','Fewer than 50']},
  clarity: {text:'Crops measure less than 30 × 30 pixels before resizing. DINOv3 and SigLIP2 differ by 0.03 percentage points in accuracy and 1.23 points in macro-recall.'},
  prompts: {text:'Adding both descriptions only at inference lowers accuracy for all five models fine-tuned on class names alone. Matching full prompts at both stages gives LLaVA 96.98%.',choices:['Zero-shot','Tuned on class names','Tuned with descriptions'],labels:variants},
  cost: {text:'MobileNetV3 leads in throughput at 446 FPS. Among the four most accurate models, SigLIP2 is fastest at 295 FPS.',labels:['Parameters (M)','GFLOPs','Hours / epoch','FPS','Accuracy (%)']}
};
const setting = $('#setting');
const expand = $('#expand');
let test, sortBy, direction, expanded, rows, columns;
function changeTest(id) {
  test = id;
  expanded = false;
  const spec = experiments[id];
  $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.test === id));
  $('#context').textContent = spec.text;
  setting.hidden = !spec.choices;
  setting.replaceChildren(...(spec.choices || []).map((s,i)=>new Option(s,i)));
  if (id === 'prompts') setting.value = '1';
  $('#metrics').textContent = ({
    cost:'Training uses four A100 GPUs. Throughput measures crop classification on one RTX 5090 and excludes detection, tracking and map registration.',
    transfer:'Top-1 accuracy (%) by held-out dataset. The average weights each target by its test image count. Pretraining overlap cannot be ruled out.',
    prompts:'Top-1 accuracy (%) by inference prompt. “Both” adds the scenario and rules. This separate experiment uses image–text pairs for SigLIP2 and five retrieved candidates for Qwen3.5.'
  })[id] || 'All scores are percentages. Accuracy is Top-1. Precision, recall and F1 are macro-averaged across classes.';
  $('.scroll').scrollLeft = 0;
  updateScores();
}
function updateScores() {
  sortBy = test === 'cost' || test === 'prompts' && setting.value === '2' ? 3 : 0;
  direction = -1;
  columns = experiments[test].labels || metrics;
  if (test === 'prompts') {
    rows = Object.entries(study.prompts).map(([name,sets])=>({name, group:'VLM',scores:sets.map(s=>s[Number(setting.value)*4])}));
  } else {
    rows = study.models.map((m,i)=>{
      let scores = m[test];
      if (test === 'transfer') scores = [scores[10],...scores.slice(0,10)];
      if (test === 'rare40' && setting.value === '1') scores = m.rare50;
      if (test === 'cost') scores = [...scores,m.overall[0]];
      return {name:m.name, group:i<11?'Supervised':i<17?'Self-supervised':'Vision-language',scores};
    });
  }
  renderTable();
}
function renderTable() {
  rows.sort((a,b)=>direction*(a.scores[sortBy]-b.scores[sortBy]) || a.name.localeCompare(b.name));
  const best = columns.map((_,i)=>(test === 'cost' && i<3 ? Math.min : Math.max)(...rows.map(r=>r.scores[i])));
  $('thead').innerHTML = '<tr><th scope="col">Model</th>'+columns.map((label,i)=>{
    const sorted = sortBy === i;
    const aria = sorted ? ' aria-sort="'+(direction===1?'ascending':'descending')+'"' : '';
    const arrow = sorted ? (direction===1?' ↑':' ↓') : ' ↕';
    return '<th scope="col"'+aria+'><button>'+label+arrow+'</button></th>';
  }).join('')+'</tr>';
  $$('th button').forEach((button,i)=>button.onclick=()=>{
    direction = sortBy===i ? -direction : test === 'cost' && i<3 ? 1 : -1;
    sortBy = i;
    renderTable();
    $$('th button')[i].focus({preventScroll:true});
  });
  $('tbody').innerHTML = rows.slice(0,expanded?rows.length:6).map(r=>
    '<tr><td>'+r.name+'<small>'+r.group+'</small></td>'+r.scores.map((v,i)=>
      '<td'+(v===best[i]?' class="best"':'')+'>'+v.toFixed(test==='cost' && i===3?0:2)+'</td>'
    ).join('')+'</tr>'
  ).join('');
  expand.hidden = rows.length<=6;
  expand.textContent = expanded?'Show fewer ↑':'Show all '+rows.length+' models ↓';
  expand.setAttribute('aria-expanded',expanded);
}
expand.onclick = () => {
  expanded = !expanded;
  renderTable();
  if(!expanded) $('.tabs').scrollIntoView();
};
setting.onchange = updateScores;
$$('.tabs button').forEach(b => b.onclick = () => changeTest(b.dataset.test));
changeTest('overall');
const sizeObserver = new ResizeObserver(() => {
  const scroller = $('.scroll');
  $('.scroll-note').hidden = scroller.scrollWidth <= scroller.clientWidth;
});
sizeObserver.observe($('table'));
sizeObserver.observe($('.scroll'));
$('#export').onclick = () => {
  const variant = setting.hidden ? test : setting.selectedOptions[0].text;
  const labels = test==='cost'?columns:columns.map(c=>c+' (%)');
  const csv = [['Setting','Model','Pretraining',...labels],...rows.map(r=>[variant,r.name,r.group,...r.scores])];
  const url = URL.createObjectURL(new Blob([csv.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));
  const link = document.createElement('a');
  link.href = url;
  const filename = test === 'rare40' ? (setting.value === '1' ? 'rare50' : 'rare40')
    : test === 'prompts' ? 'prompts-'+variant.replaceAll(' ','-') : test;
  link.download = 'TS-1M-'+filename+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};

const choice = $('#sign-choice');
const total = study.signs.length;
study.signs.forEach((sign,i)=>choice.add(new Option('Sign '+(i+1)+' / '+total,i)));
function showSign(step) {
  choice.selectedIndex = (choice.selectedIndex + step + total)%total;
  const sign = study.signs[choice.selectedIndex];
  $('#record').innerHTML = '<img src="assets/study/signs/'+sign.file+'" alt="Sign '+(choice.selectedIndex+1)+' crop">'+
    '<div><small>SigLIP2 prediction</small><b>'+sign.name+'</b><p>'+sign.scene+'</p></div>'+
    '<div><small>Qwen3.5 generated rule</small><p>'+sign.rule+'</p></div>';
}
choice.onchange = () => showSign(0);
$('#back').onclick = () => showSign(-1);
$('#forward').onclick = () => showSign(1);
showSign(0);
$('#copy').onclick = async function() {
  try {
    await navigator.clipboard.writeText($('#bib').textContent);
    this.textContent = 'Copied ✓';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#bib'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    this.textContent = document.execCommand('copy') ? 'Copied ✓' : 'Select & copy';
  }
  setTimeout(()=>this.innerHTML='<i class="far fa-copy"></i> Copy BibTeX',2200);
};
