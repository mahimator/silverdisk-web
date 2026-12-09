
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
    // Curved image tunnel and third-person chase camera.
    // Adapted from the supplied tunnel.html: the HDD follows a banked spline,
    // while a trailing camera gradually closes the distance to the complete HDD.
    // -------------------------------------------------------------------------
    const tunnelGroup = new THREE.Group();
    tunnelGroup.visible = false;
    scene.add(tunnelGroup);

    const tunnelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 12),
      new THREE.Vector3(0, 0, 0),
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
    const tunnelLength = tunnelCurve.getLength();
    const tunnelSegments = 480;
    const tunnelFrames = tunnelCurve.computeFrenetFrames(tunnelSegments, false);
    const tunnelHalfWidth = 6.4;
    const tunnelHalfHeight = 4.6;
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
    };

    function sampleTunnelFrame(u) {
      const t = THREE.MathUtils.clamp(u, 0, 1);
      const index = Math.min(Math.round(t * tunnelSegments), tunnelSegments);
      return {
        pos: tunnelCurve.getPointAt(t),
        T: tunnelFrames.tangents[index].clone(),
        N: tunnelFrames.normals[index].clone(),
        B: tunnelFrames.binormals[index].clone(),
      };
    }

    function createTunnelPosterTexture(index) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 384;
      const ctx = canvas.getContext('2d');
      const dark = index % 2 === 0;
      const base = dark ? '#111416' : '#e6e8e7';
      const ink = dark ? '#eef4f3' : '#171b1d';
      const accent = dark ? '#8bd9e8' : '#4a9eae';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 384);

      ctx.strokeStyle = dark ? 'rgba(225,242,244,.17)' : 'rgba(20,28,30,.17)';
      ctx.lineWidth = 1;
      for (let x = 24; x < 512; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 364); ctx.stroke();
      }
      for (let y = 28; y < 384; y += 32) {
        ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(494, y); ctx.stroke();
      }

      const labels = [
        'REVENUE SYSTEMS', 'OPERATIONS', 'CUSTOMER JOURNEYS',
        'CREATIVE DIRECTION', 'CONNECTED SYSTEMS', 'MEANCORE',
        'AUTOMATION', 'DIGITAL EXPERIENCE'
      ];
      ctx.fillStyle = ink;
      ctx.font = '700 35px Arial, sans-serif';
      ctx.fillText(labels[index % labels.length], 32, 92, 448);
      ctx.fillStyle = accent;
      ctx.fillRect(32, 116, 128 + (index % 4) * 34, 4);

      ctx.save();
      ctx.translate(256, 244);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      for (let ring = 0; ring < 8; ring++) {
        ctx.beginPath();
        ctx.arc(0, 0, 24 + ring * 17, 0.12 + index * 0.16, Math.PI * 1.72 + index * 0.1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = ink;
      ctx.font = '500 12px Arial, sans-serif';
      ctx.fillText('SILVER DISC  /  CONNECTED SYSTEMS', 32, 344);
      ctx.fillStyle = accent;
      ctx.font = '700 10px Arial, sans-serif';
      ctx.fillText(String(index + 1).padStart(2, '0') + '  /  08', 420, 344);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return texture;
    }

    function addTunnelMaterial(index) {
      const texture = createTunnelPosterTexture(index);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      });
      tunnelMaterials.push(material);
      tunnelBaseOpacities.push(index % 3 === 0 ? 0.58 : 0.42);
      return material;
    }

    const posterMaterials = Array.from({ length: 8 }, (_, index) => addTunnelMaterial(index));
    const sidePanelGeometry = new THREE.PlaneGeometry((tunnelLength / 38) * 0.94, tunnelHalfHeight * 0.88);
    const horizontalPanelGeometry = new THREE.PlaneGeometry(tunnelHalfWidth * 0.88, (tunnelLength / 38) * 0.94);

    const tunnelRibGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-tunnelHalfWidth, -tunnelHalfHeight, 0),
      new THREE.Vector3(tunnelHalfWidth, -tunnelHalfHeight, 0),
      new THREE.Vector3(tunnelHalfWidth, tunnelHalfHeight, 0),
      new THREE.Vector3(-tunnelHalfWidth, tunnelHalfHeight, 0),
    ]);
    const tunnelRibMaterial = new THREE.LineBasicMaterial({
      color: 0x9dcbd2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    tunnelMaterials.push(tunnelRibMaterial);
    tunnelBaseOpacities.push(0.38);

    const tunnelRingCount = 38;
    for (let ring = 1; ring < tunnelRingCount; ring++) {
      const u = ring / tunnelRingCount;
      const frame = sampleTunnelFrame(u);
      const basis = new THREE.Matrix4().makeBasis(frame.B, frame.N, frame.T.clone().negate());
      const ringQuaternion = new THREE.Quaternion().setFromRotationMatrix(basis);

      if (ring % 2 === 0) {
        const rib = new THREE.LineLoop(tunnelRibGeometry, tunnelRibMaterial);
        rib.position.copy(frame.pos);
        rib.quaternion.copy(ringQuaternion);
        tunnelGroup.add(rib);
      }

      const wallSlots = [
        { offset: new THREE.Vector3(-tunnelHalfWidth, tunnelHalfHeight * 0.48, 0), rotY: Math.PI / 2, rotX: 0, geo: sidePanelGeometry },
        { offset: new THREE.Vector3(-tunnelHalfWidth, -tunnelHalfHeight * 0.48, 0), rotY: Math.PI / 2, rotX: 0, geo: sidePanelGeometry },
        { offset: new THREE.Vector3(tunnelHalfWidth, tunnelHalfHeight * 0.48, 0), rotY: -Math.PI / 2, rotX: 0, geo: sidePanelGeometry },
        { offset: new THREE.Vector3(tunnelHalfWidth, -tunnelHalfHeight * 0.48, 0), rotY: -Math.PI / 2, rotX: 0, geo: sidePanelGeometry },
        { offset: new THREE.Vector3(-tunnelHalfWidth * 0.48, tunnelHalfHeight, 0), rotY: 0, rotX: Math.PI / 2, geo: horizontalPanelGeometry },
        { offset: new THREE.Vector3(tunnelHalfWidth * 0.48, tunnelHalfHeight, 0), rotY: 0, rotX: Math.PI / 2, geo: horizontalPanelGeometry },
        { offset: new THREE.Vector3(-tunnelHalfWidth * 0.48, -tunnelHalfHeight, 0), rotY: 0, rotX: -Math.PI / 2, geo: horizontalPanelGeometry },
        { offset: new THREE.Vector3(tunnelHalfWidth * 0.48, -tunnelHalfHeight, 0), rotY: 0, rotX: -Math.PI / 2, geo: horizontalPanelGeometry },
      ];

      wallSlots.forEach((slot, slotIndex) => {
        const materialIndex = (ring * 3 + slotIndex * 5) % posterMaterials.length;
        const panel = new THREE.Mesh(slot.geo, posterMaterials[materialIndex]);
        panel.position.copy(frame.pos).add(slot.offset.clone().applyQuaternion(ringQuaternion));
        const localRotation = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(slot.rotX, slot.rotY, 0, 'YXZ')
        );
        panel.quaternion.copy(ringQuaternion).multiply(localRotation);
        tunnelGroup.add(panel);
      });
    }

    // Continuous corner rails make the tunnel read as a physical corridor.
    const cornerRailMaterial = new THREE.MeshBasicMaterial({
      color: 0xa9e7f2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    tunnelMaterials.push(cornerRailMaterial);
    tunnelBaseOpacities.push(0.44);
    for (const xSign of [-1, 1]) {
      for (const ySign of [-1, 1]) {
        const railPoints = [];
        for (let sample = 0; sample <= tunnelSegments; sample += 4) {
          const frame = sampleTunnelFrame(sample / tunnelSegments);
          railPoints.push(
            frame.pos.clone()
              .addScaledVector(frame.B, xSign * tunnelHalfWidth)
              .addScaledVector(frame.N, ySign * tunnelHalfHeight)
          );
        }
        const railCurve = new THREE.CatmullRomCurve3(railPoints);
        const rail = new THREE.Mesh(
          new THREE.TubeGeometry(railCurve, 240, 0.018, 6, false),
          cornerRailMaterial
        );
        tunnelGroup.add(rail);
      }
    }

    // Bright portal at the far end. Its glow blooms into the final white wipe.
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
    portalGradient.addColorStop(0.14, 'rgba(246,254,255,.98)');
    portalGradient.addColorStop(0.34, 'rgba(164,235,248,.54)');
    portalGradient.addColorStop(0.72, 'rgba(83,198,220,.14)');
    portalGradient.addColorStop(1, 'rgba(0,0,0,0)');
    portalContext.fillStyle = portalGradient;
    portalContext.fillRect(0, 0, 512, 512);
    const portalTexture = new THREE.CanvasTexture(portalCanvas);
    portalTexture.colorSpace = THREE.SRGBColorSpace;

    const portalGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshBasicMaterial({
        map: portalTexture,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    portalGlow.position.z = 0.15;
    portalGroup.add(portalGlow);

    const portalCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 96),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    portalCore.position.z = 0.12;
    portalGroup.add(portalCore);

    const portalRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.055, 12, 128),
      new THREE.MeshBasicMaterial({
        color: 0xe6fbff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    portalRim.position.z = 0.08;
    portalGroup.add(portalRim);

    const portalLight = new THREE.PointLight(0xdffaff, 26, 100, 1.35);
    portalLight.position.copy(portalFrame.pos).addScaledVector(portalFrame.T, -2);
    portalLight.visible = false;
    scene.add(portalLight);

    function setTunnelFlightProgress(progress) {
      if (!tunnelState.active) return;
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      tunnelState.progress = p;

      const driveU = 0.035 + p * 0.95;
      const chaseDistance = THREE.MathUtils.lerp(8.6, 1.15, Math.pow(p, 0.78));
      const cameraU = THREE.MathUtils.clamp(driveU - chaseDistance / tunnelLength, 0.001, 0.995);

      const driveFrame = sampleTunnelFrame(driveU);
      const chaseFrame = sampleTunnelFrame(cameraU);
      const aheadFrame = sampleTunnelFrame(Math.min(0.994, driveU + 0.035));

      cartridge.position.copy(driveFrame.pos).addScaledVector(driveFrame.N, -0.56);
      const driveBasis = new THREE.Matrix4().makeBasis(
        driveFrame.B,
        driveFrame.N,
        driveFrame.T.clone().negate()
      );
      cartridge.quaternion.setFromRotationMatrix(driveBasis);
      cartridge.rotateX(-0.28);

      const cameraPosition = chaseFrame.pos.clone()
        .addScaledVector(chaseFrame.N, 0.95)
        .addScaledVector(chaseFrame.B, 0.08);
      camera.up.copy(chaseFrame.N);
      camera.position.copy(cameraPosition);

      const lookTarget = cartridge.position.clone()
        .lerp(aheadFrame.pos, 0.42)
        .addScaledVector(driveFrame.N, 0.18);
      const portalBlend = THREE.MathUtils.smoothstep(p, 0.68, 1) * 0.84;
      lookTarget.lerp(portalFrame.pos, portalBlend);
      camera.lookAt(lookTarget);

      const tunnelFade = THREE.MathUtils.clamp(p * 7.5, 0, 1);
      tunnelMaterials.forEach((material, index) => {
        material.opacity = tunnelBaseOpacities[index] * tunnelFade;
      });
      portalGlow.material.opacity = 0.72 + p * 0.28;
      portalCore.material.opacity = 0.65 + p * 0.35;
      portalLight.intensity = 18 + p * 24;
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
        camera.fov = 56;
        camera.near = 0.1;
        camera.far = 560;
        camera.updateProjectionMatrix();
        scene.background = new THREE.Color(0x02070a);
        scene.fog = new THREE.FogExp2(0x02070a, 0.0034);
        setTunnelFlightProgress(0);
      } else {
        camera.fov = tunnelState.originalFov;
        camera.near = tunnelState.originalNear;
        camera.far = tunnelState.originalFar;
        camera.updateProjectionMatrix();
        scene.background = tunnelState.originalBackground;
        scene.fog = tunnelState.originalFog;
        controls.enabled = false;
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
      renderer.setSize(safeWidth, safeHeight, false);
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