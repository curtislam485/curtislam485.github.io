const vertexSize = 12;
const vertexLimit = 1_200_000;
const orientations = {
  iso: [-1.05, 0.79],
  top: [-Math.PI / 2, Math.PI / 2],
  bottom: [-Math.PI / 2, -Math.PI / 2],
};

async function readMesh(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Assembly file unavailable");
  let bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  if (bytes.length < 8 || new TextDecoder().decode(bytes.subarray(0, 4)) !== "PCB1") throw new Error("Invalid assembly file");
  const data = new DataView(bytes.buffer);
  const count = data.getUint32(4, true);
  if (count < 3 || count > vertexLimit || count % 3 || data.byteLength !== 8 + count * vertexSize) {
    throw new Error("Invalid assembly vertex count");
  }
  const minimum = [1, 1, 1];
  const maximum = [-1, -1, -1];
  for (let offset = 8; offset < bytes.length; offset += vertexSize) {
    for (let axis = 0; axis < 3; axis++) {
      const value = data.getInt16(offset + 2 * axis, true) / 32767;
      minimum[axis] = Math.min(minimum[axis], value);
      maximum[axis] = Math.max(maximum[axis], value);
    }
  }
  const corners = [minimum[0], maximum[0]].flatMap(x =>
    [minimum[1], maximum[1]].flatMap(y => [minimum[2], maximum[2]].map(z => [x, y, z])));
  return { vertices: bytes.subarray(8), count, corners };
}

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function createProgram(gl) {
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 color;
    uniform mat3 camera;
    uniform vec2 scale;
    out vec3 meshNormal;
    out vec3 meshColor;
    void main() {
      vec3 point = camera * position;
      gl_Position = vec4(point.xy * scale, -point.z * 0.85, 1.0);
      meshNormal = normal;
      meshColor = color;
    }`);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;
    uniform vec3 eye;
    in vec3 meshNormal;
    in vec3 meshColor;
    out vec4 pixel;
    void main() {
      vec3 n = normalize(meshNormal);
      vec3 light = normalize(vec3(-0.34, -0.5, 1.0));
      float diffuse = max(dot(n, light), 0.0);
      float fill = max(dot(n, eye), 0.0);
      float specular = pow(max(dot(n, normalize(light + eye)), 0.0), 22.0);
      pixel = vec4(meshColor * (0.57 + 0.33 * diffuse + 0.10 * fill) + 0.16 * specular, 1.0);
    }`);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

function cameraBasis(yaw, pitch) {
  const x = Math.cos(yaw), y = Math.sin(yaw);
  const s = Math.sin(pitch), c = Math.cos(pitch);
  return { right: [-y, x, 0], up: [-x * s, -y * s, c], eye: [x * c, y * c, s] };
}

function projectedExtent(corners, axis) {
  const values = corners.map(point => point[0] * axis[0] + point[1] * axis[1] + point[2] * axis[2]);
  return Math.max(...values) - Math.min(...values);
}

function showAssemblyFallback(stage) {
  stage.querySelector("canvas").hidden = true;
  stage.querySelector("[data-assembly-tools]").hidden = true;
  stage.querySelector(".assembly-poster").hidden = false;
  const status = stage.querySelector(".assembly-status");
  status.textContent = "3D assembly unavailable. You can still open Gerbers.";
  status.hidden = false;
}

function renderAssembly(stage, mesh) {
  const canvas = stage.querySelector("canvas");
  const tools = stage.querySelector("[data-assembly-tools]");
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) throw new Error("WebGL is unavailable");
  const program = createProgram(gl);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  for (const [index, type, offset] of [[0, gl.SHORT, 0], [1, gl.BYTE, 6], [2, gl.UNSIGNED_BYTE, 9]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, type, true, vertexSize, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  const camera = gl.getUniformLocation(program, "camera");
  const scale = gl.getUniformLocation(program, "scale");
  const eyePosition = gl.getUniformLocation(program, "eye");

  let [yaw, pitch] = orientations.iso;
  let fitted = cameraBasis(yaw, pitch);
  let zoom = 1;
  let pending = false;

  function draw() {
    pending = false;
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height || gl.isContextLost()) return;
    const density = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * density), pixelHeight = Math.round(height * density);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      gl.viewport(0, 0, pixelWidth, pixelHeight);
    }
    const availableHeight = Math.max(1, height - 54);
    const pixelsPerUnit = Math.min(
      width * .87 / projectedExtent(mesh.corners, fitted.right),
      availableHeight * .98 / projectedExtent(mesh.corners, fitted.up),
    ) * zoom;
    const { right, up, eye } = cameraBasis(yaw, pitch);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(camera, false, right.flatMap((value, axis) => [value, up[axis], eye[axis]]));
    gl.uniform3fv(eyePosition, eye);
    gl.uniform2f(scale, pixelsPerUnit * 2 / width, pixelsPerUnit * 2 / height);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function redraw() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }

  const presetButtons = [...tools.querySelectorAll("[aria-pressed]")];
  function rotate(dx, dy) {
    yaw += dx;
    pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch + dy));
    for (const button of presetButtons) button.setAttribute("aria-pressed", "false");
    redraw();
  }

  function zoomBy(factor) {
    zoom = Math.max(.45, Math.min(7, zoom * factor));
    redraw();
  }

  stage.addEventListener("wheel", event => {
    if (canvas.hidden || !event.deltaY || event.ctrlKey || event.metaKey) return;
    const multiplier = event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? 120 : 1;
    event.preventDefault();
    zoomBy(Math.exp(-event.deltaY * multiplier * .0018));
  }, { passive: false });

  tools.addEventListener("click", event => {
    const command = event.target.closest("[data-camera]")?.dataset.camera;
    if (!command) return;
    if (command === "in" || command === "out") {
      zoomBy(command === "in" ? 1.25 : .8);
      return;
    }
    if (Object.hasOwn(orientations, command)) {
      [yaw, pitch] = orientations[command];
      for (const button of presetButtons) button.setAttribute("aria-pressed", String(button.dataset.camera === command));
    }
    fitted = cameraBasis(yaw, pitch);
    zoom = 1;
    redraw();
  });

  const pointers = new Map();
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });
  canvas.addEventListener("pointermove", event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const [x, y] = [event.clientX, event.clientY];
    const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
      const after = Math.hypot(x - other[0], y - other[1]);
      if (before > 2 && after > 2) zoomBy(after / before);
    } else {
      rotate((previous[0] - x) * .009, (y - previous[1]) * .009);
    }
    pointers.set(event.pointerId, [x, y]);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(event, ({ pointerId }) => pointers.delete(pointerId));
  }
  const arrows = { ArrowLeft: [-.13, 0], ArrowRight: [.13, 0], ArrowUp: [0, -.13], ArrowDown: [0, .13] };
  canvas.addEventListener("keydown", event => {
    if (!Object.hasOwn(arrows, event.key)) return;
    event.preventDefault();
    rotate(...arrows[event.key]);
  });
  const resize = new ResizeObserver(redraw);
  resize.observe(stage);
  canvas.addEventListener("webglcontextlost", () => {
    resize.disconnect();
    showAssemblyFallback(stage);
  });
  canvas.hidden = tools.hidden = false;
  draw();
}

const assembly = document.querySelector("[data-assembly]");
const modes = document.querySelector("[data-board-modes]");
const gerbers = document.querySelector("#board-frame");

if (assembly && modes && gerbers) {
  const status = assembly.querySelector(".assembly-status");
  const poster = assembly.querySelector(".assembly-poster");
  modes.hidden = false;
  modes.addEventListener("click", event => {
    const mode = event.target.closest("[data-board-mode]")?.dataset.boardMode;
    if (!mode) return;
    const showAssembly = mode === "assembly";
    assembly.hidden = !showAssembly;
    gerbers.hidden = showAssembly;
    if (!showAssembly && !gerbers.hasAttribute("src")) gerbers.src = gerbers.dataset.src;
    for (const button of modes.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.boardMode === mode));
    }
  });
  status.textContent = "Loading assembly…";
  status.hidden = false;
  try {
    renderAssembly(assembly, await readMesh(assembly.dataset.assembly));
    poster.hidden = status.hidden = true;
  } catch {
    showAssemblyFallback(assembly);
  }
}
