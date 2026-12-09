
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createDiskScene(container, { onDragStart = () => {}, onDragEnd = () => {} } = {}) {

    // -------------------------------------------------------------------------
    // Scene, Camera, Renderer (Strictly Pure Neutral Monochrome)
    // -------------------------------------------------------------------------
    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(
      24,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      320
    );
    camera.position.set(0, 0, 5.75);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.minDistance = 5.25;
    controls.maxDistance = 6.35;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.82;
    controls.maxPolarAngle = 2.32;
    controls.minAzimuthAngle = -0.55;
    controls.maxAzimuthAngle = 0.55;
    controls.enabled = false;
    controls.addEventListener('start', onDragStart);
    controls.addEventListener('end', onDragEnd);

    // -------------------------------------------------------------------------
    // High-Contrast Pure-Monochrome Studio PMREM Environment
    // Dark studio walls for deep blacks + crisp white softboxes for specular
    // catchlights on polycarbonate bevels, brushed shutter, and sculpted hub.
    // -------------------------------------------------------------------------
    function createStudioEnvironment(renderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x090909);

      const domeGeo = new THREE.SphereGeometry(20, 48, 32);
      const domeCanvas = document.createElement("canvas");
      domeCanvas.width = 512;
      domeCanvas.height = 256;
      const dCtx = domeCanvas.getContext("2d");
      const grad = dCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, "#4a4a4a");
      grad.addColorStop(0.32, "#1c1c1c");
      grad.addColorStop(0.5, "#101010");
      grad.addColorStop(0.68, "#1c1c1c");
      grad.addColorStop(1.0, "#3e3e3e");
      dCtx.fillStyle = grad;
      dCtx.fillRect(0, 0, 512, 256);
      const domeTex = new THREE.CanvasTexture(domeCanvas);
      domeTex.colorSpace = THREE.SRGBColorSpace;
      envScene.add(new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({
        map: domeTex,
        side: THREE.BackSide
      })));

      const addSoftbox = (w, h, lum, pos, lookAt = [0, 0, 0]) => {
        const geo = new THREE.PlaneGeometry(w, h);
        const c = new THREE.Color(lum, lum, lum);
        const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(...pos);
        mesh.lookAt(...lookAt);
        envScene.add(mesh);
      };

      // Controlled front-camera key fill (keeps flat metallic shutter at ~122/255 without washing blacks)
      addSoftbox(10.0, 7.5, 0.52, [0, 0.4, 15.0]);
      // Overhead and bottom crisp white studio strips (sculpt hub rings & polycarbonate bevels)
      addSoftbox(11.0, 3.2, 2.3, [0, 9.2, 6.0]);
      addSoftbox(10.0, 3.0, 1.8, [0, -9.2, 6.0]);
      // Angled top/bottom accent strips
      addSoftbox(4.2, 2.0, 1.6, [-5.6, 6.8, 7.2]);
      addSoftbox(4.2, 2.0, 1.6, [5.6, 6.8, 7.2]);
      // Grazing rim strips for razor-sharp edge catchlights
      addSoftbox(1.2, 13.0, 2.2, [-12.0, 0, 2.2]);
      addSoftbox(1.2, 13.0, 1.9, [12.0, 0, 2.2]);
      // Rear bounce
      addSoftbox(10.0, 8.0, 0.65, [0, 0, -15.0]);
      addSoftbox(8.0, 2.8, 1.8, [0, 8.2, -6.0]);

      const envRT = pmrem.fromScene(envScene, 0.035);
      pmrem.dispose();
      domeTex.dispose();
      return envRT.texture;
    }

    scene.environment = createStudioEnvironment(renderer);

    // Calibrated pure neutral white studio lights
    const keyTop = new THREE.DirectionalLight(0xffffff, 1.25);
    keyTop.position.set(0.8, 4.2, 5.8);
    scene.add(keyTop);

    const fillBot = new THREE.DirectionalLight(0xffffff, 0.62);
    fillBot.position.set(-1.2, -4.0, 5.2);
    scene.add(fillBot);

    const rimLeft = new THREE.DirectionalLight(0xffffff, 0.95);
    rimLeft.position.set(-5.5, 0.8, 2.0);
    scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xffffff, 0.65);
    rimRight.position.set(5.5, 0.6, 2.0);
    scene.add(rimRight);

    const rearKey = new THREE.DirectionalLight(0xffffff, 1.0);
    rearKey.position.set(1.2, 2.6, -6.0);
    scene.add(rearKey);

    const ambient = new THREE.AmbientLight(0xffffff, 0.16);
    scene.add(ambient);

    // -------------------------------------------------------------------------
    // Procedural Textures (Pure Neutral Grayscale, Calibrated to Reference)
    // -------------------------------------------------------------------------

    // 1. Subtle Translucent Polycarbonate Shell Surface & Internal Depth Texture
    // Maps world (x in [-1, 1], y in [-0.95, 0.95]) to subtle internal molding depth,
    // darker cavity AO near the circular disc well, and faint frosted grain.
    function createShellDepthTexture() {
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      // Mid-light neutral translucent polycarbonate base
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0.0, "#7c7c7c");
      bg.addColorStop(0.35, "#8a8a8a");
      bg.addColorStop(0.7, "#828282");
      bg.addColorStop(1.0, "#767676");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Subtle darker translucent cavity shading hugging the disc well (centered at 0.5315, 0.4905)
      const dcx = size * 0.5315;
      const dcy = size * 0.4905;
      const wellAO = ctx.createRadialGradient(dcx, dcy, size * 0.425, dcx, dcy, size * 0.50);
      wellAO.addColorStop(0.0, "rgba(18, 18, 18, 0.72)");
      wellAO.addColorStop(0.28, "rgba(42, 42, 42, 0.42)");
      wellAO.addColorStop(0.62, "rgba(90, 90, 90, 0.14)");
      wellAO.addColorStop(1.0, "rgba(130, 130, 130, 0.0)");
      ctx.fillStyle = wellAO;
      ctx.fillRect(0, 0, size, size);

      // Subtle translucent internal wall shadow lines along top & bottom edges
      const topBar = ctx.createLinearGradient(0, 0, 0, 44);
      topBar.addColorStop(0, "rgba(195,195,195,0.45)");
      topBar.addColorStop(0.35, "rgba(75,75,75,0.35)");
      topBar.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topBar;
      ctx.fillRect(0, 0, size, 44);

      const botBar = ctx.createLinearGradient(0, size - 44, 0, size);
      botBar.addColorStop(0, "rgba(0,0,0,0)");
      botBar.addColorStop(0.65, "rgba(75,75,75,0.30)");
      botBar.addColorStop(1, "rgba(200,200,200,0.45)");
      ctx.fillStyle = botBar;
      ctx.fillRect(0, size - 44, size, 44);

      // Subtle organic frosted polycarbonate micro-variation
      let seed = 9001;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 240; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 14 + rand() * 52;
        const v = rand() > 0.5 ? 200 : 50;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${v},${v},${v},0.035)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    }

    // 2. Silky Tactile Brushed Stainless Steel Shutter Texture (Calibrated to ~122/255)
    function createShutterTextures() {
      const size = 512;
      const colorCanvas = document.createElement("canvas");
      colorCanvas.width = size;
      colorCanvas.height = size;
      const cCtx = colorCanvas.getContext("2d");

      const roughCanvas = document.createElement("canvas");
      roughCanvas.width = size;
      roughCanvas.height = size;
      const rCtx = roughCanvas.getContext("2d");

      // Satin brushed steel directional shading (brighter upper-left, deeper lower-right)
      const grad = cCtx.createLinearGradient(0, 0, size * 0.9, size);
      grad.addColorStop(0.0, "#a8a8a8");
      grad.addColorStop(0.35, "#8f8f8f");
      grad.addColorStop(0.68, "#9c9c9c");
      grad.addColorStop(1.0, "#7c7c7c");
      cCtx.fillStyle = grad;
      cCtx.fillRect(0, 0, size, size);

      rCtx.fillStyle = "#6e6e6e";
      rCtx.fillRect(0, 0, size, size);

      // Soft cloudy tactile metal patina matching /tmp/ref_shutter.png
      let seed = 2026;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < 280; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const rad = 10 + rand() * 44;
        const bright = rand() > 0.48 ? 225 : 42;
        const alpha = 0.035 + rand() * 0.055;
        const rg = cCtx.createRadialGradient(x, y, 0, x, y, rad);
        rg.addColorStop(0, `rgba(${bright},${bright},${bright},${alpha})`);
        rg.addColorStop(1, `rgba(${bright},${bright},${bright},0)`);
        cCtx.fillStyle = rg;
        cCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

        const rTone = rand() > 0.5 ? 165 : 64;
        const rr = rCtx.createRadialGradient(x, y, 0, x, y, rad);
        rr.addColorStop(0, `rgba(${rTone},${rTone},${rTone},0.18)`);
        rr.addColorStop(1, `rgba(${rTone},${rTone},${rTone},0)`);
        rCtx.fillStyle = rr;
        rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }

      // Very delicate, silky micro-brushed hairline sheen (no harsh vertical striping)
      for (let i = 0; i < 650; i++) {
        const x = rand() * size;
        const v = rand() > 0.5 ? 240 : 40;
        cCtx.fillStyle = `rgba(${v},${v},${v},0.015)`;
        cCtx.fillRect(x, 0, 1, size);
      }

      const map = new THREE.CanvasTexture(colorCanvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;

      const roughnessMap = new THREE.CanvasTexture(roughCanvas);
      roughnessMap.anisotropy = 8;

      return { map, roughnessMap };
    }

    // 3. Embossed "JAPAN" Mold Stamp Texture (Upper Right Edge)
    function createJapanBadgeTexture() {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 460;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#6c6c6c";
      ctx.fillRect(0, 0, 160, 460);

      ctx.strokeStyle = "#3a3a3a";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 144, 444);
      ctx.strokeStyle = "#a6a6a6";
      ctx.lineWidth = 4;
      ctx.strokeRect(15, 15, 130, 430);

      ctx.save();
      ctx.translate(80, 230);
      ctx.rotate(-Math.PI / 2);
      ctx.font = "700 66px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#3e3e3e";
      ctx.fillText("JAPAN", -3, 3);
      ctx.fillStyle = "#ababab";
      ctx.fillText("JAPAN", 2, -2);
      ctx.fillStyle = "#7a7a7a";
      ctx.fillText("JAPAN", 0, 0);
      ctx.restore();

      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      return map;
    }

    // 4. Smoked Window Interior Texture (deep smoked black + subtle diagonal internal mechanism)
    function createSmokedWindowTexture() {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 768;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#080808";
      ctx.fillRect(0, 0, 256, 768);

      // Subtle diagonal internal mechanism seen behind dark smoked polycarbonate
      ctx.save();
      const grad = ctx.createLinearGradient(0, 560, 256, 340);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.5, "rgba(170,170,170,0.18)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.translate(128, 490);
      ctx.rotate(-0.62);
      ctx.fillRect(-190, -34, 380, 68);
      ctx.restore();

      // Secondary upper faint diagonal reflection
      ctx.save();
      const grad2 = ctx.createLinearGradient(0, 320, 256, 200);
      grad2.addColorStop(0, "rgba(255,255,255,0)");
      grad2.addColorStop(0.5, "rgba(150,150,150,0.12)");
      grad2.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad2;
      ctx.translate(130, 280);
      ctx.rotate(-0.62);
      ctx.fillRect(-160, -18, 320, 36);
      ctx.restore();

      // Faint circular boss shadow inside smoked window
      const rg = ctx.createRadialGradient(110, 320, 8, 110, 320, 64);
      rg.addColorStop(0, "rgba(120,120,120,0.14)");
      rg.addColorStop(0.55, "rgba(28,28,28,0.10)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(20, 230, 180, 180);

      // Deep dark edges inside smoked pocket
      const vGrad = ctx.createLinearGradient(0, 0, 256, 0);
      vGrad.addColorStop(0.0, "rgba(0,0,0,0.65)");
      vGrad.addColorStop(0.18, "rgba(55,55,55,0.08)");
      vGrad.addColorStop(0.84, "rgba(20,20,20,0.08)");
      vGrad.addColorStop(1.0, "rgba(0,0,0,0.72)");
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, 256, 768);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // 5. Faint Laser-Etched Hub Micro-Code (Upper-Right Arc matching /tmp/ref_hub.png)
    function createHubEtchTexture() {
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size, size);

      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.fillStyle = "rgba(185,185,185,0.32)";
      ctx.font = "600 9px Satoshi, sans-serif";
      const chars = "MD-74W  0418";
      const radius = 212;
      // Upper-right quadrant (+32 deg to +72 deg clockwise from top)
      const startAngle = 0.48;
      for (let i = 0; i < chars.length; i++) {
        const a = startAngle + i * 0.048;
        ctx.save();
        ctx.rotate(a);
        ctx.fillText(chars[i], 0, -radius);
        ctx.restore();
      }
      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // -------------------------------------------------------------------------
    // Custom Real-Time View-Dependent Ward Anisotropic Silver Optical Disc Shader
    // Silky liquid-silver studio lobes calibrated to measured reference profile:
    //   0 & 180 deg  -> ~36/255 velvety charcoal-graphite
    //   60/120 & 255/285 deg -> ~185/255 luminous satin silver
    //   90 & 270 deg -> ~165/255 subtle twin-peak saddle
    // -------------------------------------------------------------------------
    function createAnisotropicDiscMaterial() {
      return new THREE.ShaderMaterial({
        uniforms: {
          uSpinAngle: { value: 0.0 }
        },
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;
          varying mat3 vNormalMatrixWorld;

          void main() {
            vLocalPos = position;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vNormalMatrixWorld = mat3(modelMatrix);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uSpinAngle;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;
          varying mat3 vNormalMatrixWorld;

          float hash(float n) {
            return fract(sin(n) * 43758.5453123);
          }

          float noise1D(float x) {
            float i = floor(x);
            float f = fract(x);
            float u = f * f * (3.0 - 2.0 * f);
            return mix(hash(i), hash(i + 1.0), u);
          }

          float wardAniso(vec3 L, vec3 V, vec3 N, vec3 T, vec3 B, float alphaT, float alphaB) {
            vec3 H = normalize(L + V);
            float NdotL = max(dot(N, L), 0.001);
            float NdotV = max(dot(N, V), 0.001);
            float NdotH = max(dot(N, H), 0.0001);
            float HdotT = dot(H, T);
            float HdotB = dot(H, B);
            float exponent = -2.0 * (
              (HdotT * HdotT) / (alphaT * alphaT) +
              (HdotB * HdotB) / (alphaB * alphaB)
            ) / (1.0 + NdotH);
            return exp(exponent) * sqrt(NdotL * NdotV);
          }

          void main() {
            vec3 N = normalize(vWorldNormal);
            if (!gl_FrontFacing) N = -N;
            vec3 V = normalize(cameraPosition - vWorldPos);

            float r = length(vLocalPos.xy);
            float rNorm = clamp((r - 0.432) / (0.836 - 0.432), 0.0, 1.0);
            float theta = atan(vLocalPos.y, vLocalPos.x);

            vec3 localRadial = normalize(vec3(vLocalPos.xy, 0.0));
            vec3 localTangent = normalize(vec3(-vLocalPos.y, vLocalPos.x, 0.0));
            vec3 B = normalize(vNormalMatrixWorld * localRadial);
            vec3 T = normalize(vNormalMatrixWorld * localTangent);

            // Silky, ultra-subtle brushed radial sheen (tied to local disc coords so it spins smoothly)
            float angleDeg = (theta + 3.14159265) * 57.29578;
            float radialSilk =
              (noise1D(angleDeg * 0.45) - 0.5) * 0.026 +
              (noise1D(angleDeg * 1.6 + 11.3) - 0.5) * 0.014;

            // Whisper-fine concentric optical sheen (zero harsh moire!)
            float microRing = sin(rNorm * 95.0) * 0.004;

            // Measured radial falloff: slightly brighter near inner halo, smoothly tapering outward
            float bandFalloff = mix(1.06, 0.77, smoothstep(0.0, 1.0, rNorm));
            float innerEdge = smoothstep(0.0, 0.025, rNorm);
            float outerEdge = 1.0 - smoothstep(0.955, 1.0, rNorm) * 0.25;

            // Broad silky anisotropic lobes matching the reference's vertical bow-tie
            float alphaT = 0.22 + radialSilk * 0.14;
            float alphaB = 0.90;

            float spec = 0.0;
            // Twin upper softboxes -> luminous 60..120 deg band with gentle 90 deg saddle
            spec += 0.45 * wardAniso(normalize(vec3( 0.46,  0.94, 1.05)), V, N, T, B, alphaT, alphaB);
            spec += 0.45 * wardAniso(normalize(vec3(-0.46,  0.94, 1.05)), V, N, T, B, alphaT, alphaB);
            // Twin lower softboxes -> luminous 245..295 deg band with gentle 270 deg saddle
            spec += 0.44 * wardAniso(normalize(vec3( 0.38, -0.95, 1.05)), V, N, T, B, alphaT, alphaB);
            spec += 0.44 * wardAniso(normalize(vec3(-0.38, -0.95, 1.05)), V, N, T, B, alphaT, alphaB);

            // Soft secondary radial sheen ribs (subtle silky highlights inside the main lobes)
            float midT = 0.085;
            spec += 0.14 * wardAniso(normalize(vec3( 0.62,  0.84, 1.0)), V, N, T, B, midT, 0.78);
            spec += 0.14 * wardAniso(normalize(vec3(-0.62,  0.84, 1.0)), V, N, T, B, midT, 0.78);
            spec += 0.12 * wardAniso(normalize(vec3( 0.50, -0.88, 1.0)), V, N, T, B, midT, 0.78);
            spec += 0.12 * wardAniso(normalize(vec3(-0.50, -0.88, 1.0)), V, N, T, B, midT, 0.78);

            // Velvety dark charcoal base (~36/255 at 0 & 180 deg)
            float NdotV = max(dot(N, V), 0.0);
            float baseTone = 0.125 + 0.025 * NdotV;

            float lum = (baseTone + spec * 0.72) * bandFalloff * innerEdge * outerEdge;
            lum += radialSilk * (0.28 + spec * 0.55) + microRing;

            // Subtle Fresnel polish when orbiting at grazing 3D angles
            float fresnel = pow(1.0 - NdotV, 3.0) * 0.16;
            lum = clamp(lum + fresnel, 0.12, 0.88);

            gl_FragColor = vec4(vec3(lum), 1.0);
          }
        `
      });
    }

    // -------------------------------------------------------------------------
    // Custom Sculpted Multi-Ring Dark Hub Shader (Matches /tmp/ref_hub.png!)
    // Renders crisp concentric glossy-black & satin-graphite optical clamp rings
    // with view-dependent soft overhead crescent sheen and zero muddiness.
    // -------------------------------------------------------------------------
    function createHubSurfaceMaterial() {
      return new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;

          void main() {
            vLocalPos = position;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPos;

          void main() {
            vec3 N = normalize(vWorldNormal);
            if (!gl_FrontFacing) N = -N;
            vec3 V = normalize(cameraPosition - vWorldPos);
            float r = length(vLocalPos.xy);
            float upFactor = vLocalPos.y / max(r, 0.001);

            // Studio overhead & subtle bottom softbox vectors
            vec3 Ltop = normalize(vec3(0.05, 0.85, 0.95));
            vec3 Lbot = normalize(vec3(-0.05, -0.85, 0.95));
            vec3 Htop = normalize(Ltop + V);
            vec3 Hbot = normalize(Lbot + V);

            float specTop = pow(max(dot(N, Htop), 0.0), 22.0);
            float specBot = pow(max(dot(N, Hbot), 0.0), 20.0);
            float diff = max(dot(N, Ltop), 0.0) * 0.65 + max(dot(N, Lbot), 0.0) * 0.35;

            // Concentric anatomical tonal zones measured directly from /tmp/ref_hub.png:
            float baseLum = 0.02;
            float specWeight = 0.08;

            if (r < 0.042) {
              // Pitch-black center spindle bore (~4/255)
              baseLum = 0.016;
              specWeight = 0.01;
            } else if (r < 0.140) {
              // Inner recessed satin-graphite clamp plate (~30-34/255)
              baseLum = 0.125;
              specWeight = 0.06;
            } else if (r < 0.204) {
              // Raised glossy inner clamping ridge (~42..87/255 soft top crescent!)
              float ridge = smoothstep(0.140, 0.162, r) * (1.0 - smoothstep(0.180, 0.204, r));
              baseLum = 0.075 + ridge * 0.11;
              specWeight = 0.28;
            } else if (r < 0.310) {
              // Deep pitch-black recessed valley (~4-10/255)
              baseLum = 0.022;
              specWeight = 0.05;
            } else if (r < 0.360) {
              // Raised outer satin-black collar (~32..48/255)
              float collar = smoothstep(0.310, 0.326, r) * (1.0 - smoothstep(0.344, 0.360, r));
              baseLum = 0.055 + collar * 0.105;
              specWeight = 0.20;
            } else {
              // Outer pitch-black trench right inside the frosted white halo (~4/255)
              baseLum = 0.014;
              specWeight = 0.03;
            }

            // Crisp soft studio ring highlights between sculpted tiers (matches /tmp/ref_hub.png)
            float lipBore = exp(-pow((r - 0.043) / 0.005, 2.0)) * 0.14;
            float lipInner = exp(-pow((r - 0.158) / 0.014, 2.0)) * (0.08 + 0.18 * max(upFactor, 0.0));
            float lipInnerBot = exp(-pow((r - 0.172) / 0.010, 2.0)) * (0.04 + 0.08 * max(-upFactor, 0.0));
            float lipOuter = exp(-pow((r - 0.322) / 0.011, 2.0)) * (0.07 + 0.06 * abs(upFactor));

            float lum = baseLum * (0.72 + 0.42 * diff) + (specTop * 0.72 + specBot * 0.36) * specWeight + lipBore + lipInner + lipInnerBot + lipOuter;
            lum = clamp(lum, 0.016, 0.48);

            gl_FragColor = vec4(vec3(lum), 1.0);
          }
        `
      });
    }

    // -------------------------------------------------------------------------
    // Geometry Helpers
    // -------------------------------------------------------------------------
    function createPillPath(cx, cy, w, h) {
      const r = Math.min(w, h) / 2;
      const hw = w / 2;
      const hh = h / 2;
      const p = new THREE.Path();
      p.moveTo(cx - hw + r, cy - hh);
      p.lineTo(cx + hw - r, cy - hh);
      p.absarc(cx + hw - r, cy - hh + r, r, -Math.PI / 2, 0, false);
      p.lineTo(cx + hw, cy + hh - r);
      p.absarc(cx + hw - r, cy + hh - r, r, 0, Math.PI / 2, false);
      p.lineTo(cx - hw + r, cy + hh);
      p.absarc(cx - hw + r, cy + hh - r, r, Math.PI / 2, Math.PI, false);
      p.lineTo(cx - hw, cy - hh + r);
      p.absarc(cx - hw + r, cy - hh + r, r, Math.PI, Math.PI * 1.5, false);
      return p;
    }

    function createPillShape(w, h) {
      const r = Math.min(w, h) / 2;
      const hw = w / 2;
      const hh = h / 2;
      const s = new THREE.Shape();
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
      s.lineTo(hw, hh - r);
      s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
      s.lineTo(-hw + r, hh);
      s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(-hw, -hh + r);
      s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
      return s;
    }

    // -------------------------------------------------------------------------
    // Cartridge Assembly (Exact Measured Proportions: W = 2.00, H = 1.90)
    // Main shell front face sits cleanly at Z_FRONT = +0.080
    // -------------------------------------------------------------------------
    const cartridge = new THREE.Group();
    cartridge.rotation.set(0.045, -0.13, -0.035);
    scene.add(cartridge);

    const W = 2.0;
    const H = 1.90;
    const CORNER_R = 0.11;
    const DISC_CX = 0.063;
    const DISC_CY = 0.018;
    const DISC_WELL_R = 0.872;
    const Z_FRONT = 0.080;

    // Pure Neutral Grayscale Materials calibrated directly to measured reference values
    const shellDepthTex = createShellDepthTexture();
    const shellBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: shellDepthTex,
      roughness: 0.44,
      metalness: 0.05,
      clearcoat: 0.58,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.72
    });

    const shellRibMat = new THREE.MeshPhysicalMaterial({
      color: 0x868686,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.88
    });

    const shellHighlightRimMat = new THREE.MeshStandardMaterial({
      color: 0xb8b8b8,
      roughness: 0.25,
      metalness: 0.15
    });

    const shellBossFillMat = new THREE.MeshPhysicalMaterial({
      color: 0x727272,
      roughness: 0.44,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.72
    });

    const shellRecessMat = new THREE.MeshPhysicalMaterial({
      color: 0x545454,
      roughness: 0.46,
      metalness: 0.05,
      clearcoat: 0.38,
      clearcoatRoughness: 0.20,
      envMapIntensity: 0.68
    });

    const darkSmokedMat = new THREE.MeshPhysicalMaterial({
      color: 0x060606,
      roughness: 0.20,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.95
    });

    const darkSmokedGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x090909,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.15
    });

    const pitchBlackMat = new THREE.MeshBasicMaterial({ color: 0x020202 });

    const screwMat = new THREE.MeshStandardMaterial({
      color: 0x0e0e0e,
      metalness: 0.62,
      roughness: 0.34,
      envMapIntensity: 0.85
    });

    // -------------------------------------------------------------------------
    // 1. Main Molded Polycarbonate Shell Body
    // -------------------------------------------------------------------------
    const shellGroup = new THREE.Group();
    cartridge.add(shellGroup);

    function createMainShellShape() {
      const hw = W / 2;
      const hh = H / 2;
      const r = CORNER_R;
      const s = new THREE.Shape();

      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);

      // Right edge up to bottom of top-right D-notch (y = 0.615..0.815)
      s.lineTo(hw, 0.615);
      s.lineTo(hw - 0.015, 0.615);
      s.absarc(hw - 0.015, 0.715, 0.10, -Math.PI / 2, Math.PI / 2, true);
      s.lineTo(hw, 0.815);

      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

      // Central circular disc cavity hole
      const discHole = new THREE.Path();
      discHole.absarc(DISC_CX, DISC_CY, DISC_WELL_R, 0, Math.PI * 2, true);
      s.holes.push(discHole);

      // Top-left vertical pill alignment cutout
      s.holes.push(createPillPath(-0.665, 0.829, 0.092, 0.148));

      // Bottom-left circular alignment cutout
      const blHole = new THREE.Path();
      blHole.absarc(-0.665, -0.850, 0.056, 0, Math.PI * 2, true);
      s.holes.push(blHole);

      return s;
    }

    const mainShellGeo = new THREE.ExtrudeGeometry(createMainShellShape(), {
      depth: 0.128,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 5,
      curveSegments: 72
    });
    mainShellGeo.translate(0, 0, -0.064);

    // Map world X/Y cleanly into 0..1 UVs for the shell depth & AO texture
    const mPos = mainShellGeo.attributes.position;
    const mUV = mainShellGeo.attributes.uv;
    for (let i = 0; i < mPos.count; i++) {
      const u = (mPos.getX(i) + W / 2) / W;
      const v = (mPos.getY(i) + H / 2) / H;
      mUV.setXY(i, u, v);
    }
    mUV.needsUpdate = true;

    const mainShell = new THREE.Mesh(mainShellGeo, shellBodyMat);
    shellGroup.add(mainShell);

    // Dark recessed circular shadow bezel hugging the inner wall of the disc well
    const wellOuterBezel = new THREE.Mesh(
      new THREE.TorusGeometry(DISC_WELL_R + 0.008, 0.022, 18, 128),
      shellRecessMat
    );
    wellOuterBezel.position.set(DISC_CX, DISC_CY, Z_FRONT - 0.008);
    wellOuterBezel.scale.set(1, 1, 0.65);
    shellGroup.add(wellOuterBezel);

    const wellDarkGap = new THREE.Mesh(
      new THREE.TorusGeometry(DISC_WELL_R - 0.014, 0.018, 16, 128),
      pitchBlackMat
    );
    wellDarkGap.position.set(DISC_CX, DISC_CY, 0.048);
    wellDarkGap.scale.set(1, 1, 2.2);
    shellGroup.add(wellDarkGap);

    // Pitch-black cavity backing behind the disc
    const cavityBack = new THREE.Mesh(
      new THREE.CircleGeometry(DISC_WELL_R + 0.01, 96),
      pitchBlackMat
    );
    cavityBack.position.set(DISC_CX, DISC_CY, -0.056);
    shellGroup.add(cavityBack);

    // -------------------------------------------------------------------------
    // 1A. Far-Left Smoked Glass Spine Rail & Top-Left Smoked Pocket
    // -------------------------------------------------------------------------
    function createLeftSmokedRail(y0, y1, roundTop = false, roundBot = false) {
      const xL = -1.004;
      const xR = -0.896;
      const r = 0.105;
      const s = new THREE.Shape();
      s.moveTo(roundBot ? xL + r : xL, y0);
      s.lineTo(xR, y0);
      s.lineTo(xR, y1);
      s.lineTo(roundTop ? xL + r : xL, y1);
      if (roundTop) s.quadraticCurveTo(xL, y1, xL, y1 - r);
      s.lineTo(xL, roundBot ? y0 + r : y0);
      if (roundBot) s.quadraticCurveTo(xL, y0, xL + r, y0);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.150,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 3,
        curveSegments: 24
      });
      geo.translate(0, 0, -0.075);
      return new THREE.Mesh(geo, darkSmokedGlassMat);
    }

    shellGroup.add(createLeftSmokedRail(0.525, 0.952, true, false));
    shellGroup.add(createLeftSmokedRail(-0.952, -0.32, false, true));

    // Subtle dark-glass semicircular grip catchlight on upper-left outer edge
    const glassCatchMat = new THREE.MeshStandardMaterial({
      color: 0x525252,
      roughness: 0.18,
      metalness: 0.35
    });
    const tlGripArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.064, 0.0045, 10, 24, Math.PI),
      glassCatchMat
    );
    tlGripArc.rotation.z = -Math.PI / 2;
    tlGripArc.position.set(-0.996, 0.72, Z_FRONT + 0.005);
    shellGroup.add(tlGripArc);

    // Subtle vertical glossy glass refraction hairlines on lower-left smoked spine
    const blSpineLine1 = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.56, 0.004), glassCatchMat);
    blSpineLine1.position.set(-0.970, -0.64, Z_FRONT + 0.005);
    const blSpineLine2 = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.56, 0.004), glassCatchMat);
    blSpineLine2.position.set(-0.916, -0.64, Z_FRONT + 0.005);
    shellGroup.add(blSpineLine1, blSpineLine2);

    // Top-left dark smoked stepped pocket right under top-left screw (above Z_FRONT!)
    const tlPocketShape = new THREE.Shape();
    tlPocketShape.moveTo(-0.905, 0.445);
    tlPocketShape.lineTo(-0.742, 0.445);
    tlPocketShape.lineTo(-0.702, 0.53);
    tlPocketShape.lineTo(-0.702, 0.755);
    tlPocketShape.quadraticCurveTo(-0.735, 0.765, -0.742, 0.798);
    tlPocketShape.lineTo(-0.905, 0.798);
    tlPocketShape.closePath();

    const tlPocket = new THREE.Mesh(
      new THREE.ExtrudeGeometry(tlPocketShape, { depth: 0.010, bevelEnabled: false }),
      darkSmokedMat
    );
    tlPocket.position.z = Z_FRONT - 0.004;
    shellGroup.add(tlPocket);

    // Crisp bright horizontal polycarbonate ledge right above top-left smoked pocket
    const tlLedge = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.011, 0.008),
      shellHighlightRimMat
    );
    tlLedge.position.set(-0.822, 0.802, Z_FRONT + 0.006);
    shellGroup.add(tlLedge);

    // Pitch-black circular recessed hole inside top-left smoked pocket
    const tlDarkHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.010, 36),
      pitchBlackMat
    );
    tlDarkHole.rotation.x = Math.PI / 2;
    tlDarkHole.position.set(-0.810, 0.745, Z_FRONT + 0.004);
    shellGroup.add(tlDarkHole);

    // -------------------------------------------------------------------------
    // 1B. Left Smoked Optical Window + Crisp Hairline Rim + 8 Dashed Ticks
    // -------------------------------------------------------------------------
    function createWindowChannelShape() {
      const s = new THREE.Shape();
      s.moveTo(-0.865, -0.778);
      s.lineTo(-0.745, -0.778);
      s.quadraticCurveTo(-0.692, -0.778, -0.692, -0.725);
      s.lineTo(-0.692, 0.255);
      s.quadraticCurveTo(-0.692, 0.295, -0.735, 0.295);
      s.lineTo(-0.902, 0.295);
      s.lineTo(-0.902, -0.742);
      s.quadraticCurveTo(-0.868, -0.748, -0.865, -0.778);
      s.closePath();
      return s;
    }

    const smokedWindowTex = createSmokedWindowTexture();
    const smokedWindowMat = new THREE.MeshPhysicalMaterial({
      map: smokedWindowTex,
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.09,
      envMapIntensity: 0.85
    });

    const windowPlateGeo = new THREE.ExtrudeGeometry(createWindowChannelShape(), {
      depth: 0.010,
      bevelEnabled: false,
      curveSegments: 24
    });
    const wPos = windowPlateGeo.attributes.position;
    const wUV = windowPlateGeo.attributes.uv;
    for (let i = 0; i < wPos.count; i++) {
      wUV.setXY(i, (wPos.getX(i) + 0.902) / 0.21, (wPos.getY(i) + 0.778) / 1.073);
    }
    wUV.needsUpdate = true;

    const windowPlate = new THREE.Mesh(windowPlateGeo, smokedWindowMat);
    windowPlate.position.z = Z_FRONT - 0.004;
    shellGroup.add(windowPlate);

    // Crisp bright hairline rim framing the smoked optical window
    const windowRimPts = [
      new THREE.Vector3(-0.902, 0.296, Z_FRONT + 0.007),
      new THREE.Vector3(-0.732, 0.296, Z_FRONT + 0.007),
      new THREE.Vector3(-0.706, 0.286, Z_FRONT + 0.007),
      new THREE.Vector3(-0.692, 0.258, Z_FRONT + 0.007),
      new THREE.Vector3(-0.692, -0.728, Z_FRONT + 0.007),
      new THREE.Vector3(-0.705, -0.764, Z_FRONT + 0.007),
      new THREE.Vector3(-0.742, -0.778, Z_FRONT + 0.007),
      new THREE.Vector3(-0.864, -0.778, Z_FRONT + 0.007),
      new THREE.Vector3(-0.875, -0.752, Z_FRONT + 0.007),
      new THREE.Vector3(-0.902, -0.742, Z_FRONT + 0.007)
    ];
    const windowRimCurve = new THREE.CatmullRomCurve3(windowRimPts, false, "catmullrom", 0.15);
    const windowRim = new THREE.Mesh(
      new THREE.TubeGeometry(windowRimCurve, 64, 0.0042, 8, false),
      shellHighlightRimMat
    );
    shellGroup.add(windowRim);

    // Exact 8 tapering silver-white dashed index ticks along right edge of window
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xcfcfcf });
    const tickSpecs = [
      [-0.312, 0.058],
      [-0.390, 0.058],
      [-0.468, 0.056],
      [-0.542, 0.052],
      [-0.606, 0.028],
      [-0.654, 0.020],
      [-0.696, 0.022],
      [-0.736, 0.016]
    ];
    tickSpecs.forEach(([ty, th]) => {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.015, th, 0.004), tickMat);
      tick.position.set(-0.716, ty, Z_FRONT + 0.008);
      shellGroup.add(tick);
    });

    // -------------------------------------------------------------------------
    // 1C. Four Deep-Contrast Countersunk Phillips Screws (Seated cleanly on Z_FRONT)
    // -------------------------------------------------------------------------
    function addPhillipsScrew(x, y) {
      const g = new THREE.Group();
      g.position.set(x, y, 0);

      // Raised molded circular collar
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.013, 14, 36),
        shellRibMat
      );
      collar.position.z = Z_FRONT + 0.002;
      collar.scale.set(1, 1, 0.55);
      g.add(collar);

      // Dark countersunk pocket well
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.060, 0.060, 0.008, 32),
        darkSmokedMat
      );
      well.rotation.x = Math.PI / 2;
      well.position.z = Z_FRONT + 0.001;
      g.add(well);

      // Dark gunmetal screw head
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.010, 28),
        screwMat
      );
      head.rotation.x = Math.PI / 2;
      head.position.z = Z_FRONT + 0.004;
      g.add(head);

      // Crisp Phillips cross slots
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.012, 0.004), pitchBlackMat);
      s1.position.z = Z_FRONT + 0.009;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.050, 0.004), pitchBlackMat);
      s2.position.z = Z_FRONT + 0.009;
      g.add(s1, s2);

      // Rear face screw
      const backHead = head.clone();
      backHead.position.z = -Z_FRONT - 0.004;
      g.add(backHead);

      shellGroup.add(g);
    }

    addPhillipsScrew(-0.816, 0.884); // Top-Left
    addPhillipsScrew(0.822, 0.878);  // Top-Right
    addPhillipsScrew(-0.828, -0.856);// Bottom-Left
    addPhillipsScrew(0.779, -0.724); // Bottom-Right (inset)

    // -------------------------------------------------------------------------
    // 1D. Sculpted Corner Molded Details (All Positioned Cleanly Above Z_FRONT!)
    // -------------------------------------------------------------------------
    function addEjectorBoss(x, y, radius = 0.052, hasCenterDisc = false, zOff = 0.002) {
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.010, 12, 32),
        shellRibMat
      );
      outer.position.set(x, y, Z_FRONT + zOff);
      outer.scale.set(1, 1, 0.5);
      shellGroup.add(outer);

      const inner = new THREE.Mesh(
        new THREE.CylinderGeometry(radius - 0.009, radius - 0.009, 0.006, 28),
        hasCenterDisc ? shellRibMat : shellBossFillMat
      );
      inner.rotation.x = Math.PI / 2;
      inner.position.set(x, y, Z_FRONT + zOff - 0.001);
      shellGroup.add(inner);
    }

    // --- TOP-LEFT ---
    const pillOuter = createPillShape(0.146, 0.204);
    pillOuter.holes.push(createPillPath(0, 0, 0.094, 0.150));
    const pillRim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pillOuter, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2
      }),
      shellRibMat
    );
    pillRim.position.set(-0.665, 0.829, Z_FRONT - 0.002);
    shellGroup.add(pillRim);

    // Pitch-black liner inside pill & bottom-left hole so edges stay pure black
    const blHoleLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.175, 32),
      pitchBlackMat
    );
    blHoleLiner.rotation.x = Math.PI / 2;
    blHoleLiner.position.set(-0.665, -0.850, 0);
    shellGroup.add(blHoleLiner);

    addEjectorBoss(-0.495, 0.885, 0.056, false);
    addEjectorBoss(-0.345, 0.892, 0.042, false);
    addEjectorBoss(-0.820, 0.365, 0.056, false);

    // --- TOP-RIGHT (Now cleanly ABOVE Z_FRONT so the dark dimple & ribs pop!) ---
    const trDimpleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.015, 14, 36),
      shellRibMat
    );
    trDimpleRing.position.set(0.822, 0.715, Z_FRONT + 0.003);
    trDimpleRing.scale.set(1, 1, 0.55);
    shellGroup.add(trDimpleRing);

    // Dark glossy recessed circular dimple right under top-right screw!
    const trDimple = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.046, 0.012, 32),
      darkSmokedMat
    );
    trDimple.rotation.x = Math.PI / 2;
    trDimple.position.set(0.822, 0.715, Z_FRONT + 0.002);
    shellGroup.add(trDimple);

    // Glossy dark D-shaped side cutout insert on upper-right edge
    const dNotchInsert = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.154, 32, 1, false, Math.PI, Math.PI),
      darkSmokedGlassMat
    );
    dNotchInsert.rotation.x = Math.PI / 2;
    dNotchInsert.position.set(0.988, 0.715, 0.0);
    shellGroup.add(dNotchInsert);

    // Crisp rim arc hugging the inner edge of the D-notch
    const dNotchRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.096, 0.007, 10, 28, Math.PI),
      shellHighlightRimMat
    );
    dNotchRim.rotation.z = Math.PI / 2;
    dNotchRim.position.set(0.988, 0.715, Z_FRONT + 0.003);
    shellGroup.add(dNotchRim);

    addEjectorBoss(0.495, 0.885, 0.048, false);
    const trTopRib = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.014, 0.008), shellRecessMat);
    trTopRib.position.set(0.56, 0.916, Z_FRONT + 0.002);
    const trVertRib = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.008), shellRecessMat);
    trVertRib.position.set(0.875, 0.54, Z_FRONT + 0.002);
    shellGroup.add(trTopRib, trVertRib);

    // Embossed "JAPAN" mold stamp on upper-right edge
    const japanBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.225, 0.010),
      new THREE.MeshStandardMaterial({
        map: createJapanBadgeTexture(),
        roughness: 0.42,
        metalness: 0.06
      })
    );
    japanBadge.position.set(0.948, 0.468, Z_FRONT + 0.003);
    shellGroup.add(japanBadge);

    const underJapanBox = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.008), shellRecessMat);
    underJapanBox.position.set(0.952, 0.328, Z_FRONT + 0.002);
    shellGroup.add(underJapanBox);

    // Right edge vertical molded channel pockets
    const rightChanUpper = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.26, 0.008), shellRecessMat);
    rightChanUpper.position.set(0.955, 0.14, Z_FRONT + 0.002);
    const rightChanLower = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.008), shellRecessMat);
    rightChanLower.position.set(0.955, -0.24, Z_FRONT + 0.002);
    shellGroup.add(rightChanUpper, rightChanLower);
    addEjectorBoss(0.928, -0.455, 0.048, false);

    // --- BOTTOM-LEFT ---
    const blHoleCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 14, 36),
      shellRibMat
    );
    blHoleCollar.position.set(-0.665, -0.850, Z_FRONT + 0.002);
    blHoleCollar.scale.set(1, 1, 0.55);
    shellGroup.add(blHoleCollar);

    addEjectorBoss(-0.511, -0.844, 0.062, false);
    addEjectorBoss(-0.378, -0.856, 0.042, false);

    const botRailBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.008), shellRibMat);
    botRailBar.position.set(-0.61, -0.922, Z_FRONT + 0.002);
    shellGroup.add(botRailBar);

    // --- BOTTOM-RIGHT (Write-Protect Lock Mechanism & Stepped Ribs — Cleanly Above Z_FRONT) ---
    addEjectorBoss(0.894, -0.736, 0.056, false);

    const lockHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.138, 0.008),
      shellRecessMat
    );
    lockHousing.position.set(0.775, -0.855, Z_FRONT + 0.001);
    shellGroup.add(lockHousing);

    const lockSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.128, 0.098, 0.010),
      darkSmokedMat
    );
    lockSlot.position.set(0.705, -0.855, Z_FRONT + 0.003);
    shellGroup.add(lockSlot);

    const lockSlider = new THREE.Mesh(
      new THREE.BoxGeometry(0.168, 0.120, 0.012),
      shellRibMat
    );
    lockSlider.position.set(0.865, -0.855, Z_FRONT + 0.004);
    shellGroup.add(lockSlider);

    addEjectorBoss(0.894, -0.852, 0.050, true, 0.009);

    // Stepped L-shaped molded rib wrapping around the left of lock cavity
    const stepRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.010), shellRibMat);
    stepRib1.position.set(0.61, -0.788, Z_FRONT + 0.004);
    const stepRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.124, 0.010), shellRibMat);
    stepRib2.position.set(0.545, -0.848, Z_FRONT + 0.004);
    const stepRib3 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.010), shellRibMat);
    stepRib3.position.set(0.72, -0.928, Z_FRONT + 0.004);
    shellGroup.add(stepRib1, stepRib2, stepRib3);

    addEjectorBoss(0.455, -0.862, 0.044, false);

    // -------------------------------------------------------------------------
    // 2. Brushed Stainless Steel Sliding Shutter (Exact Silhouette + 3 Notches)
    // -------------------------------------------------------------------------
    const shutterGroup = new THREE.Group();
    cartridge.add(shutterGroup);

    const shutterTex = createShutterTextures();
    const shutterMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8c8c8,
      map: shutterTex.map,
      roughnessMap: shutterTex.roughnessMap,
      roughness: 0.34,
      metalness: 0.52,
      clearcoat: 0.28,
      clearcoatRoughness: 0.20,
      envMapIntensity: 1.05
    });

    function createShutterShape() {
      const s = new THREE.Shape();
      s.moveTo(-1.006, -0.331);
      s.lineTo(-0.922, -0.331);
      s.lineTo(-0.922, -0.285);
      // Bottom 3rd notch
      s.lineTo(-0.968, -0.285);
      s.lineTo(-0.968, -0.258);
      // Wide central rectangular shutter plate
      s.lineTo(-0.758, -0.258);
      s.quadraticCurveTo(-0.716, -0.258, -0.716, -0.212);
      s.lineTo(-0.716, 0.232);
      s.quadraticCurveTo(-0.716, 0.279, -0.758, 0.279);
      s.lineTo(-0.885, 0.279);
      s.quadraticCurveTo(-0.918, 0.279, -0.918, 0.315);
      // Upper narrow rail with 2 crisp dark mechanical slots
      s.lineTo(-0.918, 0.352);
      s.lineTo(-0.968, 0.352);
      s.lineTo(-0.968, 0.376);
      s.lineTo(-0.918, 0.376);
      s.lineTo(-0.918, 0.428);
      s.lineTo(-0.968, 0.428);
      s.lineTo(-0.968, 0.452);
      s.lineTo(-0.918, 0.452);
      s.lineTo(-0.918, 0.498);
      s.quadraticCurveTo(-0.918, 0.533, -0.955, 0.533);
      s.lineTo(-1.006, 0.533);
      s.closePath();
      return s;
    }

    const shutterGeo = new THREE.ExtrudeGeometry(createShutterShape(), {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 4,
      curveSegments: 28
    });
    const sPos = shutterGeo.attributes.position;
    const sUV = shutterGeo.attributes.uv;
    for (let i = 0; i < sPos.count; i++) {
      sUV.setXY(i, (sPos.getX(i) + 1.01) / 0.30, (sPos.getY(i) + 0.34) / 0.88);
    }
    sUV.needsUpdate = true;

    const shutterFront = new THREE.Mesh(shutterGeo, shutterMat);
    shutterFront.position.z = Z_FRONT + 0.004;
    shutterGroup.add(shutterFront);

    const shutterBack = new THREE.Mesh(shutterGeo, shutterMat);
    shutterBack.position.z = -Z_FRONT - 0.016;
    shutterGroup.add(shutterBack);

    const shutterSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.872, 0.186),
      shutterMat
    );
    shutterSpine.position.set(-1.004, 0.101, 0);
    shutterGroup.add(shutterSpine);

    // -------------------------------------------------------------------------
    // 3. The Hero Silver Optical Disc + Sculpted Multi-Tier Concentric Hub
    // -------------------------------------------------------------------------
    const discGroup = new THREE.Group();
    discGroup.position.set(DISC_CX, DISC_CY, 0.010);
    cartridge.add(discGroup);

    // Silky Anisotropic Silver Optical Platter (r = 0.432..0.836)
    const platterGeo = new THREE.RingGeometry(0.432, 0.836, 180, 12);
    const platterMat = createAnisotropicDiscMaterial();

    const platterFront = new THREE.Mesh(platterGeo, platterMat);
    platterFront.position.z = 0.014;
    discGroup.add(platterFront);

    const platterBack = new THREE.Mesh(platterGeo, platterMat);
    platterBack.rotation.y = Math.PI;
    platterBack.position.z = -0.014;
    discGroup.add(platterBack);

    // Crisp Bright White-Silver Outer Rim Ring of Disc (measured lum ~235/255)
    const outerRimMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6e6e6,
      roughness: 0.22,
      metalness: 0.10,
      clearcoat: 0.55,
      envMapIntensity: 0.95
    });
    const outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.842, 0.013, 18, 128),
      outerRimMat
    );
    outerRim.scale.set(1, 1, 0.6);
    outerRim.position.z = 0.018;
    discGroup.add(outerRim);

    // Iconic Bright Frosted Inner Clamping Halo Ring (measured lum ~215/255, r = 0.396..0.440)
    const innerHaloMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8d8d8,
      roughness: 0.28,
      metalness: 0.06,
      clearcoat: 0.40,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.90
    });
    const innerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.418, 0.024, 22, 128),
      innerHaloMat
    );
    innerHalo.scale.set(1, 1, 0.42);
    innerHalo.position.z = 0.020;
    discGroup.add(innerHalo);

    // Sculpted Multi-Tiered Dark Central Hub (Matches /tmp/ref_hub.png Ring-for-Ring!)
    const hubPoints = [
      new THREE.Vector2(0.398, -0.016),
      new THREE.Vector2(0.398,  0.004),
      new THREE.Vector2(0.368,  0.004), // outer dark trench inside white ring
      new THREE.Vector2(0.354,  0.026),
      new THREE.Vector2(0.322,  0.028), // raised outer satin-black collar
      new THREE.Vector2(0.304,  0.002),
      new THREE.Vector2(0.204,  0.002), // deep pitch-black valley
      new THREE.Vector2(0.184,  0.030),
      new THREE.Vector2(0.156,  0.032), // glossy inner clamping ridge
      new THREE.Vector2(0.136,  0.020),
      new THREE.Vector2(0.044,  0.022),
      new THREE.Vector2(0.036,  0.018),
      new THREE.Vector2(0.036, -0.016)
    ];
    const hubGeo = new THREE.LatheGeometry(hubPoints, 128);
    hubGeo.rotateX(Math.PI / 2);

    const hubMesh = new THREE.Mesh(hubGeo, createHubSurfaceMaterial());
    hubMesh.position.z = 0.006;
    discGroup.add(hubMesh);

    // Faint laser-etched micro-code on upper-right arc of outer dark hub ring
    const hubEtch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({
        map: createHubEtchTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    hubEtch.position.z = 0.036;
    discGroup.add(hubEtch);

    // Pitch-black center spindle bore
    const spindleBore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.050, 48),
      pitchBlackMat
    );
    spindleBore.rotation.x = Math.PI / 2;
    spindleBore.position.z = 0.006;
    discGroup.add(spindleBore);

    // -------------------------------------------------------------------------
    // -------------------------------------------------------------------------
    // -------------------------------------------------------------------------
    // Curved image tunnel.
    // Its image library, wall proportions and spline framing follow the supplied
    // tunnel.html. The continuous dark shell keeps the gallery panels integrated.
    // -------------------------------------------------------------------------
    const tunnelGroup = new THREE.Group();
    tunnelGroup.visible = false;
    scene.add(tunnelGroup);

    const tunnelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 12),
      new THREE.Vector3(0, 0, -24),
      new THREE.Vector3(24, 9, -65),
      new THREE.Vector3(32, -12, -108),
      new THREE.Vector3(-22, -16, -155),
      new THREE.Vector3(-38, 14, -205),
      new THREE.Vector3(14, 26, -255),
      new THREE.Vector3(36, -18, -305),
      new THREE.Vector3(-12, -8, -355),
      new THREE.Vector3(0, 0, -408)
    ], false, 'catmullrom', 0.5);

    const FRAME_SEGMENTS = 480;
    const tunnelLength = tunnelCurve.getLength();
    const tunnelHalfWidth = 6.4;
    const tunnelHalfHeight = 4.6;
    const tunnelFrames = (() => {
      const tangents = [];
      const normals = [];
      const binormals = [];
      for (let i = 0; i <= FRAME_SEGMENTS; i++) {
        tangents.push(tunnelCurve.getTangentAt(i / FRAME_SEGMENTS).normalize());
      }

      const worldUp = new THREE.Vector3(0, 1, 0);
      const b0 = new THREE.Vector3().crossVectors(tangents[0], worldUp).normalize();
      const n0 = new THREE.Vector3().crossVectors(b0, tangents[0]).normalize();
      normals.push(n0);
      binormals.push(b0);

      const axis = new THREE.Vector3();
      const rotation = new THREE.Matrix4();
      const banking = 1.15;

      for (let i = 1; i <= FRAME_SEGMENTS; i++) {
        const previousNormal = normals[i - 1].clone();
        axis.crossVectors(tangents[i - 1], tangents[i]);
        if (axis.lengthSq() > 1e-8) {
          axis.normalize();
          const cosine = THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1);
          rotation.makeRotationAxis(axis, Math.acos(cosine));
          previousNormal.applyMatrix4(rotation);
        }

        const curvature = new THREE.Vector3().subVectors(tangents[i], tangents[i - 1]);
        const bankBias = worldUp.clone().addScaledVector(curvature, 8.2 * banking).normalize();
        previousNormal.lerp(bankBias, 0.14).normalize();

        const binormal = new THREE.Vector3().crossVectors(tangents[i], previousNormal).normalize();
        const normal = new THREE.Vector3().crossVectors(binormal, tangents[i]).normalize();
        normals.push(normal);
        binormals.push(binormal);
      }
      return { tangents, normals, binormals };
    })();

    function sampleTunnelFrame(u) {
      const t = THREE.MathUtils.clamp(u, 0, 1);
      const index = Math.min(Math.round(t * FRAME_SEGMENTS), FRAME_SEGMENTS);
      return {
        pos: tunnelCurve.getPointAt(t),
        T: tunnelFrames.tangents[index].clone(),
        N: tunnelFrames.normals[index].clone(),
        B: tunnelFrames.binormals[index].clone(),
      };
    }

const GALLERY_CATALOG = [
  { title: 'Brutalist Concrete Atrium', category: 'ARCHITECTURE // 01', desc: 'High-contrast architectural shadow study of cast-in-place concrete ribs and clerestory daylight.' },
  { title: 'Swiss Modular Typography', category: 'EDITORIAL // 02', desc: 'Asymmetric International Typographic Style poster exploring negative space and hairline rules.' },
  { title: 'Tokyo Dusk Facade Grid', category: 'PHOTOGRAPHY // 03', desc: 'Rhythmic curtain-wall window reflections captured at twilight with warm interior tungsten glow.' },
  { title: 'Topographic Elevation Study', category: 'CARTOGRAPHY // 04', desc: 'Nested contour isolines mapping continuous terrain curvature and saddle points.' },
  { title: 'Bauhaus Chromatic Balance', category: 'CONSTRUCTIVISM // 05', desc: 'Primary geometric equilibrium balancing vermilion, cobalt, and warm archival paper.' },
  { title: 'Kinetic Moiré Interference', category: 'OPTICAL LAB // 06', desc: 'Superimposed radial wave gratings generating emergent spatial interference patterns.' },
  { title: 'Nordic Pavilion Timber', category: 'MATERIALITY // 07', desc: 'Vertical cedar louvers filtering low-angle northern sunlight across a minimalist gallery.' },
  { title: 'Aerospace Wind-Tunnel Foil', category: 'ENGINEERING // 08', desc: 'Laminar streamline pressure distribution across a swept supercritical airfoil section.' },
  { title: 'Monolith Desert Horizon', category: 'LANDSCAPE // 09', desc: 'Minimalist horizon study contrasting sunlit ochre sandstone against a cobalt zenith.' },
  { title: 'DialKit Rotary Telemetry', category: 'INTERFACE // 10', desc: 'Precision vernier scale markings and tactile detent instrumentation for spatial tools.' },
  { title: 'Op-Art Perspective Vortex', category: 'PERCEPTION // 11', desc: 'Logarithmic vanishing-point checkerboard distorting perceived depth and focal length.' },
  { title: 'Glass Pavilion Reflection', category: 'ARCHITECTURE // 12', desc: 'Transparent structural glazing framing misty pine silhouettes at dawn.' },
  { title: 'Oscilloscope Lissajous', category: 'SIGNAL // 13', desc: 'Harmonic phase-locked sine waveforms plotted on a phosphor-grid CRT display.' },
  { title: 'Kyoto Zen Stone Raking', category: 'SPATIAL // 14', desc: 'Concentric gravel ripples surrounding weathered basalt monoliths in raked morning light.' },
  { title: 'Industrial Braun Schematic', category: 'PRODUCT // 15', desc: 'Orthographic elevation drawing of an anodized aluminum acoustic control console.' },
  { title: 'Alpine Ridge Alpenglow', category: 'PHOTOGRAPHY // 16', desc: 'Telephoto compression of snow-dusted granite peaks bathed in warm sunset light.' }
];

const textureLibrary = [];

function generateGalleryTextures() {
  if (textureLibrary.length > 0) return textureLibrary;

  GALLERY_CATALOG.forEach((meta, idx) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#F2F1ED';
    ctx.fillRect(0, 0, 512, 384);

    const pad = 22;
    const w = 512 - pad * 2;
    const h = 384 - pad * 2 - 26;
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, w, h);
    ctx.clip();

    const variant = idx % 16;

    if (variant === 0) {
      const grad = ctx.createLinearGradient(pad, pad, pad + w, pad + h);
      grad.addColorStop(0, '#2C2E30');
      grad.addColorStop(0.55, '#6E7175');
      grad.addColorStop(1, '#D6D4CE');
      ctx.fillStyle = grad;
      ctx.fillRect(pad, pad, w, h);
      ctx.fillStyle = '#18191B';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(pad + i * 68, pad, 24, h);
      }
      ctx.fillStyle = 'rgba(255, 250, 238, 0.34)';
      ctx.beginPath();
      ctx.moveTo(pad + 120, pad);
      ctx.lineTo(pad + w, pad + 180);
      ctx.lineTo(pad + w, pad + h);
      ctx.lineTo(pad + 40, pad + h);
      ctx.fill();
    } else if (variant === 1) {
      ctx.fillStyle = '#EAE8E1';
      ctx.fillRect(pad, pad, w, h);
      ctx.fillStyle = '#D93829';
      ctx.beginPath();
      ctx.arc(pad + w * 0.68, pad + h * 0.45, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141414';
      ctx.font = 'bold 54px Inter, sans-serif';
      ctx.fillText('Z-AXIS', pad + 24, pad + 95);
      ctx.fillText('02 // 26', pad + 24, pad + 150);
      ctx.fillRect(pad + 24, pad + 175, 190, 4);
      ctx.font = '12px monospace';
      ctx.fillText('SPATIAL CORRIDOR SYSTEM', pad + 24, pad + 205);
    } else if (variant === 2) {
      const sky = ctx.createLinearGradient(0, pad, 0, pad + h);
      sky.addColorStop(0, '#131B2E');
      sky.addColorStop(1, '#2C3E5E');
      ctx.fillStyle = sky;
      ctx.fillRect(pad, pad, w, h);
      const cols = 10, rows = 7;
      const cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const lit = ((r * 7 + col * 13) % 5 === 0) || ((r + col) % 4 === 1);
          ctx.fillStyle = lit ? (col % 2 === 0 ? '#F6C677' : '#9ED0E6') : '#1A2438';
          ctx.fillRect(pad + col * cw + 4, pad + r * ch + 4, cw - 8, ch - 8);
        }
      }
    } else if (variant === 3) {
      ctx.fillStyle = '#171918';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = '#D4D2C8';
      ctx.lineWidth = 1.4;
      for (let r = 18; r < 220; r += 16) {
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
          const rad = r + Math.sin(a * 3 + r * 0.04) * 18 + Math.cos(a * 2) * 12;
          const px = pad + w * 0.5 + Math.cos(a) * rad * 1.25;
          const py = pad + h * 0.5 + Math.sin(a) * rad * 0.85;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (variant === 4) {
      ctx.fillStyle = '#F4F1E8';
      ctx.fillRect(pad, pad, w, h);
      ctx.fillStyle = '#1D4E89';
      ctx.fillRect(pad + 35, pad + 35, 160, 210);
      ctx.fillStyle = '#E09F3E';
      ctx.beginPath();
      ctx.arc(pad + 290, pad + 150, 88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141414';
      ctx.fillRect(pad + 140, pad + 190, 260, 28);
    } else if (variant === 5) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.5;
      for (let r = 8; r < 260; r += 7) {
        ctx.beginPath();
        ctx.arc(pad + w * 0.44, pad + h * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pad + w * 0.56, pad + h * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (variant === 6) {
      ctx.fillStyle = '#E8DFD1';
      ctx.fillRect(pad, pad, w, h);
      for (let x = pad; x < pad + w; x += 18) {
        ctx.fillStyle = (x % 36 === 0) ? '#9E734B' : '#B8895E';
        ctx.fillRect(x, pad, 11, h);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(pad, pad + h * 0.62, w, h * 0.38);
    } else if (variant === 7) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.3;
      for (let y = pad + 20; y < pad + h - 10; y += 16) {
        ctx.beginPath();
        for (let x = pad; x <= pad + w; x += 12) {
          const dx = (x - (pad + w * 0.5)) / 130;
          const dy = (y - (pad + h * 0.5)) / 90;
          const deflect = Math.exp(-(dx * dx + dy * dy)) * (dy >= 0 ? 22 : -22);
          if (x === pad) ctx.moveTo(x, y + deflect);
          else ctx.lineTo(x, y + deflect);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(pad + w * 0.5, pad + h * 0.5, 95, 22, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 8) {
      const sky = ctx.createLinearGradient(0, pad, 0, pad + h * 0.62);
      sky.addColorStop(0, '#1E3A5F');
      sky.addColorStop(1, '#6CA0DC');
      ctx.fillStyle = sky;
      ctx.fillRect(pad, pad, w, h * 0.62);
      ctx.fillStyle = '#C97A4B';
      ctx.fillRect(pad, pad + h * 0.62, w, h * 0.38);
      ctx.fillStyle = '#8F4E29';
      ctx.beginPath();
      ctx.moveTo(pad + 90, pad + h * 0.62);
      ctx.lineTo(pad + 270, pad + h * 0.44);
      ctx.lineTo(pad + w, pad + h * 0.62);
      ctx.fill();
    } else if (variant === 9) {
      ctx.fillStyle = '#161618';
      ctx.fillRect(pad, pad, w, h);
      const cx = pad + w / 2, cy = pad + h / 2;
      ctx.strokeStyle = '#EAEAE6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 96, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        const r1 = i % 3 === 0 ? 78 : 86;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * 96, cy + Math.sin(ang) * 96);
        ctx.stroke();
      }
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 68, cy - 48);
      ctx.stroke();
    } else if (variant === 10) {
      ctx.fillStyle = '#111111';
      ctx.fillRect(pad, pad, w, h);
      const cx = pad + w / 2, cy = pad + h / 2;
      for (let i = 12; i >= 1; i--) {
        ctx.fillStyle = i % 2 === 0 ? '#F5F5F2' : '#141414';
        const rw = (w / 12) * i;
        const rh = (h / 12) * i;
        ctx.fillRect(cx - rw / 2, cy - rh / 2, rw, rh);
      }
    } else if (variant === 11) {
      const mist = ctx.createLinearGradient(0, pad, 0, pad + h);
      mist.addColorStop(0, '#CBD5E1');
      mist.addColorStop(1, '#94A3B8');
      ctx.fillStyle = mist;
      ctx.fillRect(pad, pad, w, h);
      ctx.fillStyle = '#334155';
      for (let t = 0; t < 6; t++) {
        const tx = pad + 45 + t * 75;
        ctx.beginPath();
        ctx.moveTo(tx, pad + 60);
        ctx.lineTo(tx - 28, pad + h);
        ctx.lineTo(tx + 28, pad + h);
        ctx.fill();
      }
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.strokeRect(pad + 36, pad + 32, w - 72, h - 64);
    } else if (variant === 12) {
      ctx.fillStyle = '#0B1310';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
      ctx.lineWidth = 1;
      for (let x = pad; x < pad + w; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + h); ctx.stroke();
      }
      for (let y = pad; y < pad + h; y += 28) {
        ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + w, y); ctx.stroke();
      }
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.02) {
        const lx = pad + w / 2 + Math.sin(3 * t + 0.5) * 165;
        const ly = pad + h / 2 + Math.sin(4 * t) * 105;
        if (t === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    } else if (variant === 13) {
      ctx.fillStyle = '#DCD9D0';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = '#B8B4A8';
      ctx.lineWidth = 2;
      for (let y = pad + 12; y < pad + h; y += 10) {
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(pad + w, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#4A4945';
      ctx.beginPath();
      ctx.ellipse(pad + 175, pad + 155, 42, 28, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(pad + 325, pad + 185, 28, 20, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 14) {
      ctx.fillStyle = '#E5E5E2';
      ctx.fillRect(pad, pad, w, h);
      ctx.strokeStyle = '#1E1E1E';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pad + 45, pad + 42, w - 90, h - 84);
      ctx.fillStyle = '#1E1E1E';
      for (let gx = pad + 72; gx < pad + 240; gx += 12) {
        for (let gy = pad + 68; gy < pad + h - 68; gy += 12) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.beginPath(); ctx.arc(pad + 340, pad + 115, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(pad + 340, pad + 195, 28, 0, Math.PI * 2); ctx.stroke();
    } else {
      const sky = ctx.createLinearGradient(0, pad, 0, pad + h);
      sky.addColorStop(0, '#273449');
      sky.addColorStop(0.65, '#E29578');
      sky.addColorStop(1, '#FFDDD2');
      ctx.fillStyle = sky;
      ctx.fillRect(pad, pad, w, h);
      ctx.fillStyle = '#1F242D';
      ctx.beginPath();
      ctx.moveTo(pad, pad + h);
      ctx.lineTo(pad + 135, pad + 95);
      ctx.lineTo(pad + 250, pad + 185);
      ctx.lineTo(pad + 365, pad + 75);
      ctx.lineTo(pad + w, pad + h);
      ctx.fill();
    }

    ctx.restore();

    ctx.fillStyle = '#141414';
    ctx.font = '500 11px monospace';
    ctx.fillText(`FIG.${(idx + 1).toString().padStart(2, '0')} — ${meta.title.toUpperCase()}`, pad, 384 - 14);
    ctx.fillStyle = '#6E6E6A';
    ctx.font = '10px monospace';
    ctx.fillText(meta.category, 512 - pad - 115, 384 - 14);

    ctx.strokeStyle = 'rgba(20, 20, 20, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 510, 382);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    textureLibrary.push({
      texture: tex,
      dataUrl: c.toDataURL('image/png'),
      meta
    });
  });

  return textureLibrary;
}



    const tunnelMaterials = [];
    const tunnelBaseOpacities = [];
    const tunnelState = {
      active: false,
      progress: 0,
      originalFov: camera.fov,
      originalNear: camera.near,
      originalFar: camera.far,
      originalBackground: scene.background,
      originalFog: scene.fog,
      originalScale: cartridge.scale.clone(),
      originalPosition: cartridge.position.clone(),
      originalQuaternion: cartridge.quaternion.clone(),
      originalCameraPosition: camera.position.clone(),
      originalCameraUp: camera.up.clone(),
      originalCameraQuaternion: camera.quaternion.clone(),
      transitionBlend: 1,
      transitionFrom: null,
      transitionTo: null,
    };

    // Build four continuous dark surfaces behind the framed image plates.
    // This prevents the corridor from reading as separate floating posters.
    function createTunnelBackingSurface(corners) {
      const positions = [];
      const indices = [];
      for (let i = 0; i <= FRAME_SEGMENTS; i++) {
        const frame = sampleTunnelFrame(i / FRAME_SEGMENTS);
        for (const corner of corners) {
          const point = frame.pos.clone()
            .addScaledVector(frame.B, corner[0])
            .addScaledVector(frame.N, corner[1]);
          positions.push(point.x, point.y, point.z);
        }
        if (i < FRAME_SEGMENTS) {
          const base = i * 2;
          indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const material = new THREE.MeshBasicMaterial({
        color: 0x080d10,
        side: THREE.DoubleSide,
        roughness: 1,
      });
      tunnelMaterials.push(material);
      tunnelBaseOpacities.push(1);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 0;
      tunnelGroup.add(mesh);
    }

    createTunnelBackingSurface([
      [-tunnelHalfWidth, -tunnelHalfHeight],
      [-tunnelHalfWidth, tunnelHalfHeight],
    ]);
    createTunnelBackingSurface([
      [tunnelHalfWidth, -tunnelHalfHeight],
      [tunnelHalfWidth, tunnelHalfHeight],
    ]);
    createTunnelBackingSurface([
      [-tunnelHalfWidth, tunnelHalfHeight],
      [tunnelHalfWidth, tunnelHalfHeight],
    ]);
    createTunnelBackingSurface([
      [-tunnelHalfWidth, -tunnelHalfHeight],
      [tunnelHalfWidth, -tunnelHalfHeight],
    ]);

    // The reference uses 78 sections and 16 image plates. Keeping this density
    // preserves the intended gallery rhythm and near-1.3:1 image proportions.
    const textures = generateGalleryTextures();
    const ringCount = 78;
    const stepT = 0.96 / ringCount;
    const segmentLength = (tunnelLength * 0.96) / ringCount;
    const panelWidth = segmentLength * 0.94;
    const sidePanelHeight = (tunnelHalfHeight * 2) * 0.44;
    const topPanelWidth = (tunnelHalfWidth * 2) * 0.44;

    const sidePanelGeometry = new THREE.PlaneGeometry(panelWidth, sidePanelHeight);
    const horizontalPanelGeometry = new THREE.PlaneGeometry(topPanelWidth, panelWidth);

    const ribGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-tunnelHalfWidth, -tunnelHalfHeight, 0),
      new THREE.Vector3(tunnelHalfWidth, -tunnelHalfHeight, 0),
      new THREE.Vector3(tunnelHalfWidth, tunnelHalfHeight, 0),
      new THREE.Vector3(-tunnelHalfWidth, tunnelHalfHeight, 0),
      new THREE.Vector3(-tunnelHalfWidth, -tunnelHalfHeight, 0),
    ]);
    const ribMaterial = new THREE.LineBasicMaterial({
      color: 0x3a4549,
      transparent: true,
      opacity: 0.72,
    });
    tunnelMaterials.push(ribMaterial);
    tunnelBaseOpacities.push(0.72);

    for (let ring = 1; ring < ringCount; ring++) {
      const t = ring * stepT;
      const frame = sampleTunnelFrame(t);
      const basis = new THREE.Matrix4().makeBasis(frame.B, frame.N, frame.T.clone().negate());
      const ringQuaternion = new THREE.Quaternion().setFromRotationMatrix(basis);

      if (ring % 2 === 0) {
        const rib = new THREE.LineLoop(ribGeometry, ribMaterial);
        rib.position.copy(frame.pos);
        rib.quaternion.copy(ringQuaternion);
        rib.renderOrder = 1;
        tunnelGroup.add(rib);
      }

      const wallSlots = [
        {
          offset: new THREE.Vector3(-tunnelHalfWidth + 0.026, tunnelHalfHeight * 0.48, 0),
          rotY: Math.PI / 2, rotX: 0, geometry: sidePanelGeometry,
        },
        {
          offset: new THREE.Vector3(-tunnelHalfWidth + 0.026, -tunnelHalfHeight * 0.48, 0),
          rotY: Math.PI / 2, rotX: 0, geometry: sidePanelGeometry,
        },
        {
          offset: new THREE.Vector3(tunnelHalfWidth - 0.026, tunnelHalfHeight * 0.48, 0),
          rotY: -Math.PI / 2, rotX: 0, geometry: sidePanelGeometry,
        },
        {
          offset: new THREE.Vector3(tunnelHalfWidth - 0.026, -tunnelHalfHeight * 0.48, 0),
          rotY: -Math.PI / 2, rotX: 0, geometry: sidePanelGeometry,
        },
        {
          offset: new THREE.Vector3(-tunnelHalfWidth * 0.48, tunnelHalfHeight - 0.026, 0),
          rotY: 0, rotX: Math.PI / 2, geometry: horizontalPanelGeometry,
        },
        {
          offset: new THREE.Vector3(tunnelHalfWidth * 0.48, tunnelHalfHeight - 0.026, 0),
          rotY: 0, rotX: Math.PI / 2, geometry: horizontalPanelGeometry,
        },
        {
          offset: new THREE.Vector3(-tunnelHalfWidth * 0.48, -tunnelHalfHeight + 0.026, 0),
          rotY: 0, rotX: -Math.PI / 2, geometry: horizontalPanelGeometry,
        },
        {
          offset: new THREE.Vector3(tunnelHalfWidth * 0.48, -tunnelHalfHeight + 0.026, 0),
          rotY: 0, rotX: -Math.PI / 2, geometry: horizontalPanelGeometry,
        },
      ];

      wallSlots.forEach((slot, slotIndex) => {
        const textureItem = textures[(ring * 5 + slotIndex * 3) % textures.length];
        const material = new THREE.MeshBasicMaterial({
          map: textureItem.texture,
          side: THREE.DoubleSide,
          color: 0xffffff,
          toneMapped: false,
        });
        tunnelMaterials.push(material);
        tunnelBaseOpacities.push(0.96);

        const panel = new THREE.Mesh(slot.geometry, material);
        panel.position.copy(frame.pos).add(slot.offset.clone().applyQuaternion(ringQuaternion));
        const localRotation = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(slot.rotX, slot.rotY, 0, 'YXZ')
        );
        panel.quaternion.copy(ringQuaternion).multiply(localRotation);
        panel.renderOrder = 2;
        tunnelGroup.add(panel);
      });
    }

    // A subtle cool rim on the four tunnel edges ties the image plates together.
    const edgeMaterial = new THREE.MeshBasicMaterial({
      color: 0x74c8d5,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    tunnelMaterials.push(edgeMaterial);
    tunnelBaseOpacities.push(0.28);

    for (const side of [-1, 1]) {
      for (const roof of [-1, 1]) {
        const railPoints = [];
        for (let i = 0; i <= FRAME_SEGMENTS; i += 3) {
          const frame = sampleTunnelFrame(i / FRAME_SEGMENTS);
          railPoints.push(
            frame.pos.clone()
              .addScaledVector(frame.B, side * tunnelHalfWidth)
              .addScaledVector(frame.N, roof * tunnelHalfHeight)
          );
        }
        const railCurve = new THREE.CatmullRomCurve3(railPoints);
        const rail = new THREE.Mesh(
          new THREE.TubeGeometry(railCurve, 240, 0.012, 5, false),
          edgeMaterial
        );
        rail.renderOrder = 3;
        tunnelGroup.add(rail);
      }
    }

    // The portal is a real 3D object at the end of the same spline.
    const portalFrame = sampleTunnelFrame(0.998);
    const portalBasis = new THREE.Matrix4().makeBasis(
      portalFrame.B,
      portalFrame.N,
      portalFrame.T.clone().negate()
    );
    const portalGroup = new THREE.Group();
    portalGroup.position.copy(portalFrame.pos);
    portalGroup.quaternion.setFromRotationMatrix(portalBasis);
    portalGroup.visible = false;
    scene.add(portalGroup);

    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 512;
    portalCanvas.height = 512;
    const portalContext = portalCanvas.getContext('2d');
    const portalGradient = portalContext.createRadialGradient(256, 256, 0, 256, 256, 256);
    portalGradient.addColorStop(0, 'rgba(255,255,255,1)');
    portalGradient.addColorStop(0.18, 'rgba(249,254,255,.99)');
    portalGradient.addColorStop(0.42, 'rgba(151,224,237,.42)');
    portalGradient.addColorStop(0.78, 'rgba(66,173,193,.08)');
    portalGradient.addColorStop(1, 'rgba(0,0,0,0)');
    portalContext.fillStyle = portalGradient;
    portalContext.fillRect(0, 0, 512, 512);
    const portalTexture = new THREE.CanvasTexture(portalCanvas);
    portalTexture.colorSpace = THREE.SRGBColorSpace;

    const portalGlowMaterial = new THREE.MeshBasicMaterial({
      map: portalTexture,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), portalGlowMaterial);
    portalGlow.position.z = 0.16;
    portalGroup.add(portalGlow);

    const portalCoreMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const portalCore = new THREE.Mesh(
      new THREE.CircleGeometry(4.45, 96),
      portalCoreMaterial
    );
    portalCore.position.z = 0.12;
    portalGroup.add(portalCore);

    const portalRimMaterial = new THREE.MeshBasicMaterial({
      color: 0xe7fbff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const portalRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.65, 0.05, 12, 128),
      portalRimMaterial
    );
    portalRim.position.z = 0.08;
    portalGroup.add(portalRim);

    const portalLight = new THREE.PointLight(0xdffaff, 0, 100, 1.35);
    portalLight.visible = false;
    portalLight.position.copy(portalFrame.pos).addScaledVector(portalFrame.T, -3);
    scene.add(portalLight);

    function setTunnelFlightProgress(progress) {
      if (!tunnelState.active) return;
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      tunnelState.progress = p;

      const driveU = 0.025 + p * 0.965;
      // Keep the HDD comfortably in frame. The camera closes the gap without
      // overtaking it or collapsing into its rear face.
      const chaseDistance = THREE.MathUtils.lerp(7.0, 3.1, Math.pow(p, 0.86));
      const cameraU = THREE.MathUtils.clamp(
        driveU - chaseDistance / tunnelLength,
        0.001,
        0.995
      );

      const driveFrame = sampleTunnelFrame(driveU);
      const chaseFrame = sampleTunnelFrame(cameraU);
      const aheadFrame = sampleTunnelFrame(Math.min(0.997, driveU + 0.045));

      cartridge.position.copy(driveFrame.pos)
        .addScaledVector(driveFrame.N, -0.58);
      const driveBasis = new THREE.Matrix4().makeBasis(
        driveFrame.B,
        driveFrame.N,
        driveFrame.T.clone().negate()
      );
      cartridge.quaternion.setFromRotationMatrix(driveBasis);
      cartridge.rotateX(-0.34);

      const cameraPosition = chaseFrame.pos.clone()
        .addScaledVector(chaseFrame.N, 0.92);
      camera.up.copy(chaseFrame.N);
      camera.position.copy(cameraPosition);

      const lookTarget = cartridge.position.clone()
        .lerp(aheadFrame.pos, 0.42)
        .addScaledVector(driveFrame.N, 0.22);
      const portalBlend = THREE.MathUtils.smoothstep(p, 0.72, 1) * 0.88;
      lookTarget.lerp(portalFrame.pos, portalBlend);
      camera.lookAt(lookTarget);

      const galleryFade = 0.94 + 0.06 * THREE.MathUtils.smoothstep(p, 0, 0.22);
      tunnelMaterials.forEach((material, index) => {
        material.opacity = tunnelBaseOpacities[index] * galleryFade * tunnelState.transitionBlend;
      });

      const portalReveal = THREE.MathUtils.smoothstep(p, 0.68, 1);
      portalGlowMaterial.opacity = portalReveal * 0.96;
      portalCoreMaterial.opacity = portalReveal * 0.92;
      portalRimMaterial.opacity = portalReveal * 0.78;
      portalLight.intensity = portalReveal * 34;
    }

    function setTunnelFlightTransition(progress) {
      if (!tunnelState.active || !tunnelState.transitionFrom || !tunnelState.transitionTo) return;
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      const from = tunnelState.transitionFrom;
      const to = tunnelState.transitionTo;

      cartridge.position.lerpVectors(from.modelPosition, to.modelPosition, p);
      cartridge.quaternion.copy(from.modelQuaternion).slerp(to.modelQuaternion, p);
      cartridge.scale.lerpVectors(from.modelScale, to.modelScale, p);

      camera.position.lerpVectors(from.cameraPosition, to.cameraPosition, p);
      camera.quaternion.copy(from.cameraQuaternion).slerp(to.cameraQuaternion, p);
      camera.up.lerpVectors(from.cameraUp, to.cameraUp, p).normalize();
      camera.fov = THREE.MathUtils.lerp(from.cameraFov, to.cameraFov, p);
      camera.updateProjectionMatrix();

      tunnelState.transitionBlend = p;
      const fogDensity = 0.00165 * p;
      scene.fog = fogDensity > 0.00001 ? new THREE.FogExp2(0x020609, fogDensity) : tunnelState.originalFog;
      tunnelMaterials.forEach((material, index) => {
        material.opacity = tunnelBaseOpacities[index] * p;
      });
    }

    function setTunnelFlight(active) {
      const next = Boolean(active);
      if (next === tunnelState.active) return;
      tunnelState.active = next;
      tunnelGroup.visible = next;
      portalGroup.visible = next;
      portalLight.visible = next;

      if (next) {
        controls.enabled = false;
        tunnelState.transitionFrom = {
          modelPosition: cartridge.position.clone(),
          modelQuaternion: cartridge.quaternion.clone(),
          modelScale: cartridge.scale.clone(),
          cameraPosition: camera.position.clone(),
          cameraQuaternion: camera.quaternion.clone(),
          cameraUp: camera.up.clone(),
          cameraFov: camera.fov,
        };

        cartridge.scale.setScalar(1.25);
        camera.fov = 56;
        camera.near = 0.1;
        camera.far = 620;
        camera.updateProjectionMatrix();
        scene.background = new THREE.Color(0x020609);
        scene.fog = new THREE.FogExp2(0x020609, 0.00165);
        resize(window.innerWidth, window.innerHeight);

        // Calculate the tunnel's opening camera and HDD pose, then retain both
        // as targets. The visible scene starts from the exact hero pose.
        setTunnelFlightProgress(0);
        tunnelState.transitionTo = {
          modelPosition: cartridge.position.clone(),
          modelQuaternion: cartridge.quaternion.clone(),
          modelScale: cartridge.scale.clone(),
          cameraPosition: camera.position.clone(),
          cameraQuaternion: camera.quaternion.clone(),
          cameraUp: camera.up.clone(),
          cameraFov: camera.fov,
        };

        cartridge.position.copy(tunnelState.transitionFrom.modelPosition);
        cartridge.quaternion.copy(tunnelState.transitionFrom.modelQuaternion);
        cartridge.scale.copy(tunnelState.transitionFrom.modelScale);
        camera.position.copy(tunnelState.transitionFrom.cameraPosition);
        camera.quaternion.copy(tunnelState.transitionFrom.cameraQuaternion);
        camera.up.copy(tunnelState.transitionFrom.cameraUp);
        camera.fov = tunnelState.transitionFrom.cameraFov;
        camera.updateProjectionMatrix();

        tunnelState.transitionBlend = 0;
        tunnelMaterials.forEach((material) => { material.opacity = 0; });
        portalGlowMaterial.opacity = 0;
        portalCoreMaterial.opacity = 0;
        portalRimMaterial.opacity = 0;
        portalLight.intensity = 0;
      } else {
        cartridge.scale.copy(tunnelState.originalScale);
        cartridge.position.copy(tunnelState.originalPosition);
        cartridge.quaternion.copy(tunnelState.originalQuaternion);
        camera.fov = tunnelState.originalFov;
        camera.near = tunnelState.originalNear;
        camera.far = tunnelState.originalFar;
        camera.updateProjectionMatrix();
        camera.position.copy(tunnelState.originalCameraPosition);
        camera.up.copy(tunnelState.originalCameraUp);
        camera.quaternion.copy(tunnelState.originalCameraQuaternion);
        scene.background = tunnelState.originalBackground;
        scene.fog = tunnelState.originalFog;
        controls.enabled = false;
        tunnelState.transitionBlend = 1;
        tunnelState.transitionFrom = null;
        tunnelState.transitionTo = null;
        resize();
      }
    }

    // Presentation API. The site owns the cinematic movement; the scene owns the model.
    const state = { spin: true, shutterOpen: false };
    let shutterY = 0;
    const clock = new THREE.Clock();
    let animationFrame = 0;
    let disposed = false;

    function resize(width = container.clientWidth, height = container.clientHeight) {
      const safeWidth = Math.max(1, width);
      const safeHeight = Math.max(1, height);
      camera.aspect = safeWidth / safeHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(safeWidth, safeHeight, false);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
    }

    function setInteractive(enabled) {
      controls.enabled = Boolean(enabled);
    }

    function setShutterOpen(open) {
      state.shutterOpen = Boolean(open);
    }

    function setShutterManual(enabled) {
      state.shutterManual = Boolean(enabled);
    }

    function setSpin(enabled) {
      state.spin = Boolean(enabled);
    }

    // Animation Loop
    // -------------------------------------------------------------------------
    function animate() {
      if (disposed) return;
      animationFrame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (state.spin) {
        const flightSpin = tunnelState.active ? 0.55 + tunnelState.progress * 9.5 : 0.55;
        discGroup.rotation.z -= dt * flightSpin;
        platterMat.uniforms.uSpinAngle.value = discGroup.rotation.z;
      }

      if (!state.shutterManual) {
        const targetShutterY = state.shutterOpen ? 0.34 : 0;
        shutterY += (targetShutterY - shutterY) * Math.min(1, dt * 8);
        shutterGroup.position.y = shutterY;
      }

      if (!tunnelState.active) controls.update();
      renderer.render(scene, camera);
    }

    resize();
    animate();

    return {
      scene,
      camera,
      renderer,
      controls,
      model: cartridge,
      shutter: shutterGroup,
      setInteractive,
      setShutterOpen,
      setShutterManual,
      setSpin,
      setTunnelFlight,
      setTunnelFlightProgress,
      setTunnelFlightTransition,
      resize,
      dispose() {
        if (disposed) return;
        disposed = true;
        cancelAnimationFrame(animationFrame);
        controls.removeEventListener('start', onDragStart);
        controls.removeEventListener('end', onDragEnd);
        controls.dispose();
        scene.traverse((object) => {
          if (!object.geometry && !object.material) return;
          object.geometry?.dispose?.();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (!material) return;
            Object.values(material).forEach((value) => {
              if (value && value.isTexture) value.dispose();
            });
            material.dispose?.();
          });
        });
        scene.environment?.dispose?.();
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
}