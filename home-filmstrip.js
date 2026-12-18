// Sampled edges of the fully visible film windows. Coordinates are from the
// detailed 1.5× view starting at pixel (550, 419) in the original artwork.
const homeFilmFrames = [
  {
    id: "amal-trailer",
    upper: [[85,489],[144,439],[208,402],[281,372],[354,351]],
    lower: [[59,594],[132,574],[212,541],[295,510],[382,489]],
    highlight: .31,
  },
  {
    id: "tarikh-al-qoroun",
    upper: [[388,337],[460,323],[538,322],[619,327],[685,341]],
    lower: [[418,489],[485,486],[565,490],[635,502],[706,520]],
    highlight: .82,
  },
  {
    id: "excel-promotions",
    upper: [[718,354],[775,371],[845,380],[913,377],[968,355]],
    lower: [[744,525],[805,538],[870,539],[933,532],[996,511]],
    highlight: .66,
  },
  {
    id: "photographe-peintures",
    upper: [[789,130],[829,89],[876,66],[920,54],[970,55]],
    lower: [[831,228],[874,199],[916,178],[972,159],[1023,149]],
    highlight: .14,
  }
];

async function paintHomeFilmstrip(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = 1672;
  canvas.height = 941;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "studio-film-covers";
  const artwork = scene.querySelector("img");
  try { await artwork.decode(); } catch { return; }
  ctx.drawImage(artwork, 0, 0, canvas.width, canvas.height);

  function edgePoint(edge, t) {
    const at = t * (edge.length - 1);
    const i = Math.min(edge.length - 2, Math.floor(at));
    const m = at - i;
    const a = edge[Math.max(0, i - 1)], b = edge[i], c = edge[i + 1], d = edge[Math.min(i + 2, edge.length - 1)];
    return b.map((start, axis) => {
      const prev = a[axis], end = c[axis], next = d[axis];
      const value = start + .5 * m * (end - prev + m * (2 * prev - 5 * start + 4 * end - next + m * (-prev + 3 * start - 3 * end + next)));
      return (axis ? 419 : 550) + value / 1.5;
    });
  }

  function paintTriangle(texture, patch, source, target) {
    const [[ax, ay], [bx, by], [cx, cy]] = target;
    const [[su, sv], [bu, bv], [cu, cv]] = source;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const x1 = Math.min(patch.width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const y1 = Math.min(patch.height - 1, Math.ceil(Math.max(ay, by, cy)));
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + .5 - cx, py = y + .5 - cy;
        const a = ((by - cy) * px + (cx - bx) * py) / det;
        const b = ((cy - ay) * px + (ax - cx) * py) / det;
        const c = 1 - a - b;
        if (Math.min(a, b, c) < -.001) continue;

        const u = Math.max(0, Math.min(texture.width - 1, a * su + b * bu + c * cu));
        const v = Math.max(0, Math.min(texture.height - 1, a * sv + b * bv + c * cv));
        const col = Math.floor(u), row = Math.floor(v);
        const nextCol = Math.min(col + 1, texture.width - 1), nextRow = Math.min(row + 1, texture.height - 1);
        const dx = u - col, dy = v - row;
        const near = (row * texture.width + col) * 4, far = (nextRow * texture.width + col) * 4;
        const offset = (y * patch.width + x) * 4;
        for (let channel = 0; channel < 3; channel++) {
          const top = texture.data[near + channel] * (1 - dx) + texture.data[near + (nextCol - col) * 4 + channel] * dx;
          const bottom = texture.data[far + channel] * (1 - dx) + texture.data[far + (nextCol - col) * 4 + channel] * dx;
          patch.data[offset + channel] = top * (1 - dy) + bottom * dy;
        }
        patch.data[offset + 3] = 255;
      }
    }
  }

  const exposures = await Promise.all(homeFilmFrames.map(frame => {
    const cover = homeFilmCovers[frame.id];
    if (!cover) return null;
    return new Promise(resolve => {
      const photo = new Image();
      photo.onload = () => resolve({ ...frame, photo });
      photo.onerror = () => resolve(null);
      photo.src = cover;
    });
  }));

  for (const frame of exposures) {
    if (!frame) continue;
    const {photo, upper, lower, highlight} = frame;
    const segments = 30;
    const top = Array.from({length:segments + 1}, (_, i) => edgePoint(upper, i / segments));
    const bottom = Array.from({length:segments + 1}, (_, i) => edgePoint(lower, i / segments));
    const outline = [...top, ...bottom.slice().reverse()];
    const x0 = Math.floor(Math.min(...outline.map(([x]) => x)));
    const x1 = Math.ceil(Math.max(...outline.map(([x]) => x)));
    const y0 = Math.floor(Math.min(...outline.map(([,y]) => y)));
    const y1 = Math.ceil(Math.max(...outline.map(([,y]) => y)));

    const texture = document.createElement("canvas");
    texture.width = 480;
    texture.height = 270;
    const pixels = texture.getContext("2d", {willReadFrequently:true});
    pixels.filter = "brightness(.76) saturate(.83) contrast(.88)";
    const cropWidth = Math.min(photo.naturalWidth, photo.naturalHeight * 1.77);
    const cropHeight = Math.min(photo.naturalHeight, photo.naturalWidth / 1.77);
    pixels.drawImage(photo, (photo.naturalWidth - cropWidth) / 2, (photo.naturalHeight - cropHeight) / 2,
      cropWidth, cropHeight, 0, 0, texture.width, texture.height);
    const source = pixels.getImageData(0, 0, texture.width, texture.height);
    const patch = ctx.createImageData(x1 - x0, y1 - y0);
    const relative = ([x, y]) => [x - x0, y - y0];
    for (let i = 0; i < segments; i++) {
      const u0 = source.width * i / segments, u1 = source.width * (i + 1) / segments;
      paintTriangle(source, patch, [[u0,0],[u1,0],[u0,source.height]], [top[i],top[i + 1],bottom[i]].map(relative));
      paintTriangle(source, patch, [[u1,0],[u1,source.height],[u0,source.height]], [top[i + 1],bottom[i + 1],bottom[i]].map(relative));
    }
    texture.width = patch.width;
    texture.height = patch.height;
    pixels.putImageData(patch, 0, 0);
    ctx.drawImage(texture, x0, y0);

    ctx.save();
    ctx.beginPath();
    for (const [x, y] of outline) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.clip();
    const shade = ctx.createLinearGradient(x0, y0, x1, y1);
    shade.addColorStop(0, "#130b22a3");
    shade.addColorStop(.35, "#b25a4940");
    shade.addColorStop(.70, "#45334c13");
    shade.addColorStop(1, "#100d1aa1");
    ctx.fillStyle = shade;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const reflection = ctx.createLinearGradient(x0 + 12, y1, x1 - 9, y0);
    reflection.addColorStop(0, "transparent");
    reflection.addColorStop(Math.max(0, highlight - .2), "#db756d00");
    reflection.addColorStop(highlight, "#ffb49267");
    reflection.addColorStop(Math.min(1, highlight + .13), "#db756d00");
    reflection.addColorStop(1, "transparent");
    ctx.fillStyle = reflection;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
  }
  if (scene.isConnected) scene.replaceChildren(canvas);
}
