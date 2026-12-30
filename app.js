const $ = selector => document.querySelector(selector);
const canvas = $('#pose');
const ctx = canvas.getContext('2d');
const video = $('#video');
const cutoff = 0.35;
const links = [[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],
  [11,13],[13,15],[12,14],[14,16],[0,5],[0,6]];
const targets = {fall:[.32,1.35,.12],sit:[.15,.18,.10],
  kneel:[.23,.08,.02],pick:[.12,.85,.16]};
let clip = null;
let time = 0;
let last = performance.now();
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let original = false;
let url;
let timelineKey;
let timelineClip;
const colors = {'쓰러짐':'#ff787b','앉기':'#69a9f5','무릎 꿇기':'#b29afa',
  '물건 줍기':'#41e1cc','기타':'#304c60','판정 보류':'#886338','동작 확인 중':'#476779'};

function synthetic(seconds) {
  const [drop, tilt, shin] = targets[$('#scenario').value];
  let phase = Math.max(0, Math.min(1, (seconds-1.5)/1.2));
  phase = phase * phase * (3-2*phase);
  const hip = .43+drop*phase;
  const shoulder = hip-.16*Math.cos(tilt*phase);
  const x = .5-.15*Math.sin(tilt*phase);
  const knee = .63+(hip+shin-.63)*phase;
  return [[x,shoulder-.05],null,null,null,null,[x-.035,shoulder],[x+.035,shoulder],
    [x-.035,shoulder+.10],[x+.035,shoulder+.10],[x-.035,shoulder+.23],
    [x+.035,shoulder+.23],[.47,hip],[.53,hip],[.46,knee],[.54,knee],
    [.46,.84],[.54,.84]].map(point => point && [...point,1]);
}

function sample(index, fps, mask) {
  const seconds = index/fps;
  const points = clip ? (clip.frames[Math.floor(seconds*clip.fps+1e-8)] ?? []) : synthetic(seconds);
  return points.map(point => point && (mask && point[1] >= 1-mask ? [point[0],point[1],0] : point));
}

function features(points) {
  const usable = (...indices) => indices.every(i => points[i]?.[2] >= cutoff);
  if (!usable(5,6,11,12,13,14,15,16)) return null;
  const average = (a,b,axis) => (points[a][axis]+points[b][axis])/2;
  const hip = average(11,12,1);
  const shoulder = average(5,6,1);
  const aspect = clip ? clip.width/clip.height : 16/9;
  const dx = (average(5,6,0)-average(11,12,0))*aspect;
  return {hip, lean: Math.atan2(Math.abs(dx), Math.abs(hip-shoulder)),
    thigh: average(13,14,1)-hip, shin: average(15,16,1)-average(13,14,1),
    reach: [9,10].some(i => usable(i) && points[i][1] > hip+.045)};
}

function frameRule(f) {
  if (!f) return '판정 보류';
  if (f.lean > 1.05) return '쓰러짐';
  if (f.lean > .60 && f.reach) return '물건 줍기';
  if (f.lean < .55 && f.shin < .10) return '무릎 꿇기';
  if (f.lean < .55 && f.thigh < .12) return '앉기';
  return '기타';
}

function temporalRule(history, fps) {
  const current = history.at(-1);
  const label = frameRule(current);
  const recent = history.slice(-Math.ceil(.4*fps));
  if (!current || recent.some(f => !f)) return '판정 보류';
  if (recent.length < Math.ceil(.4*fps) || recent.some(f => frameRule(f) !== label)) {
    return '동작 확인 중';
  }
  if (label !== '쓰러짐') return label;
  const clear = history.filter(Boolean);
  return clear.some(f => current.hip-f.hip > .10 && f.lean < .55)
    ? label : '판정 보류';
}

function draw(points) {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const coords = point => [point[0]*canvas.width,point[1]*canvas.height];
  for (const [a,b] of links) {
    if (!points[a] || !points[b]) continue;
    const visible = Math.min(points[a][2],points[b][2]) >= cutoff;
    ctx.setLineDash(visible ? [] : [6,8]);
    ctx.strokeStyle = visible ? '#41e1cc' : '#ffb454';
    ctx.beginPath();
    ctx.moveTo(...coords(points[a]));
    ctx.lineTo(...coords(points[b]));
    ctx.stroke();
  }
}

function duration() {
  if (url && Number.isFinite(video.duration)) return video.duration;
  return clip ? clip.frames.length/clip.fps : 7;
}

function updateTimeline(fps, mask, end) {
  const key = [fps,mask,end,$('#scenario').value,Boolean(url)].join('/');
  if (key === timelineKey && clip === timelineClip) return;
  timelineKey = key;
  timelineClip = clip;
  const lanes = [[],[]];
  const window = [];
  const steps = Math.ceil(end*fps);
  for (let i=0; i<steps; i++) {
    const f = features(url && !clip ? [] : sample(i,fps,mask));
    window.push(f);
    if (window.length > Math.floor(1.5*fps)+1) window.shift();
    [frameRule(f),temporalRule(window,fps)].forEach((label,j) => {
      const tail = lanes[j].at(-1);
      if (tail?.label === label) tail.length++;
      else lanes[j].push({label,length:1});
    });
  }
  ['#frameTrack','#temporalTrack'].forEach((selector,j) => {
    $(selector).replaceChildren(...lanes[j].map(({label,length}) => {
      const chunk = document.createElement('span');
      chunk.style.flexGrow = length;
      chunk.style.backgroundColor = colors[label];
      chunk.title = label;
      return chunk;
    }));
  });
}

function render(now) {
  const end = duration();
  if (url && Number.isFinite(video.duration)) time = video.currentTime;
  else if (playing) time = (time+(now-last)/1000)%end;
  last = now;
  const fps = Math.min(clip?.fps ?? 23, Number($('#fps').value));
  const mask = Number($('#occ').value)/100;
  updateTimeline(fps,mask,end);
  const index = Math.floor(time*fps+1e-8);
  const points = url && !clip ? [] : sample(index,fps,mask);
  const current = features(points);
  const history = [];
  if (current) {
    for (let i=Math.max(0,index-Math.floor(1.5*fps)); i<=index; i++) {
      history.push(features(sample(i,fps,mask)));
    }
  }
  draw(points);
  $('#fpsOut').textContent = fps.toFixed(fps % 1 ? 2 : 0);
  $('#occOut').textContent = Math.round(mask*100)+'%';
  $('#frameLabel').textContent = frameRule(current);
  $('#temporalLabel').textContent = temporalRule(history,fps);
  $('#timecode').textContent = time.toFixed(3)+' s';
  $('#playhead').style.left = (time/end*100)+'%';
  $('#seek').value = time/end*1000;
  requestAnimationFrame(render);
}

$('#play').textContent = playing ? '일시정지' : '재생';

function updateView() {
  canvas.style.display = original ? 'none' : 'block';
  video.style.display = original ? 'block' : 'none';
  $('#viewTitle').textContent = original ? '내 영상' : '관절 움직임';
  $('.watermark').textContent = original ? '내 영상' : clip ? 'RTMPOSE · 사전 추출' :
    url ? '관절 좌표 파일 필요' : '합성';
  $('#viewToggle').disabled = !url;
  $('#viewToggle').textContent = original ? '관절 보기' : '원본 보기';
  $('#scenario').disabled = Boolean(url || clip);
}

$('#play').onclick = async () => {
  if (url) {
    if (video.paused) {
      try { await video.play(); } catch { $('#status').textContent = '영상 재생에 실패했습니다.'; }
    } else video.pause();
    playing = !video.paused;
  } else playing = !playing;
  $('#play').textContent = playing ? '일시정지' : '재생';
};
$('#seek').oninput = event => {
  time = Number(event.target.value)/1000*duration();
  if (url && Number.isFinite(video.duration)) { video.pause(); video.currentTime = time; }
  playing = false;
  $('#play').textContent = '재생';
};
$('#track').onclick = event => {
  const bounds = $('#track').getBoundingClientRect();
  $('#seek').value = 1000*(event.clientX-bounds.left)/bounds.width;
  $('#seek').oninput({target:$('#seek')});
};
$('#videoInput').onchange = event => {
  const file = event.target.files[0];
  if (!file) return;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(file);
  clip = null;
  video.src = url;
  original = true;
  playing = false;
  $('#play').textContent = '재생';
  $('#status').textContent = '이 영상에서 추출한 관절 좌표 파일(JSON)을 선택하세요.';
  updateView();
};
$('#poseInput').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.schema !== 'coco17-v1' ||
        ![data.fps,data.width,data.height].every(n => Number.isFinite(n) && n>0) ||
        !Array.isArray(data.frames) || !data.frames.length ||
        !data.frames.every(frame => Array.isArray(frame) && (frame.length === 0 ||
          (frame.length === 17 && frame.every(p => Array.isArray(p) && p.length===3 && p.every(Number.isFinite)))))) {
      throw new Error('COCO-17 파일 형식이 맞지 않습니다.');
    }
    if (url && Number.isFinite(video.duration) &&
        (video.videoWidth !== data.width || video.videoHeight !== data.height ||
          Math.abs(video.duration-data.frames.length/data.fps) > .25)) {
      throw new Error('영상과 관절 좌표 파일의 재생 시간 또는 해상도가 다릅니다.');
    }
    clip = data;
    if (!url) time = 0;
    original = false;
    $('#status').textContent = '불러온 관절 좌표로 두 가지 판정 방식을 비교합니다';
    updateView();
  } catch (error) {
    $('#status').textContent = error.message;
  } finally {
    event.target.value = '';
  }
};
$('#viewToggle').onclick = () => { original = !original; updateView(); };
updateView();
requestAnimationFrame(render);
