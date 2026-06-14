let scene, camera, renderer, galaxy, stars;
let mouseX = 0, mouseY = 0;
let targetX = 0, targetY = 0;
let isRotating = true;
let mouseXWorld = 0, mouseYWorld = 0;
let time = 0;

const PARTICLE_COUNT = 15000;
const STAR_COUNT = 3000;
const GALAXY_RADIUS = 50;
const ARMS = 4;
const ARM_SPREAD = 0.5;
const ROTATION_SPEED = 0.0003;

function init() {
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000011, 0.0008);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.z = 100;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000011);
    document.body.appendChild(renderer.domElement);

    createGalaxy();
    createStarfield();
    createNebula();

    window.addEventListener('resize', onWindowResize);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('click', onClick);
    document.addEventListener('wheel', onWheel);
    document.addEventListener('keydown', onKeyDown);

    animate();
}

function createGalaxy() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);

    const colorPalette = [
        new THREE.Color(0x7b68ee),
        new THREE.Color(0x9370db),
        new THREE.Color(0x00bfff),
        new THREE.Color(0xff69b4),
        new THREE.Color(0xffffff),
        new THREE.Color(0xffa500)
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const arm = Math.floor(Math.random() * ARMS);
        const armAngle = (arm / ARMS) * Math.PI * 2;
        const distance = Math.random() * GALAXY_RADIUS;
        const spinAngle = distance * 0.05;
        const randomAngle = (Math.random() - 0.5) * ARM_SPREAD * (1 + distance * 0.02);

        const angle = armAngle + spinAngle + randomAngle;
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;
        const y = (Math.random() - 0.5) * Math.exp(-distance * 0.03) * 8;

        positions[i3] = x;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z;

        velocities[i3] = 0;
        velocities[i3 + 1] = 0;
        velocities[i3 + 2] = 0;

        const colorChoice = distance < 10 ? colorPalette[Math.floor(Math.random() * 3)] :
                           distance < 30 ? colorPalette[Math.floor(Math.random() * 4) + 2] :
                           colorPalette[Math.floor(Math.random() * 2) + 4];

        colors[i3] = colorChoice.r;
        colors[i3 + 1] = colorChoice.g;
        colors[i3 + 2] = colorChoice.b;

        sizes[i] = Math.random() * 2 + 0.5;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            pixelRatio: { value: renderer.getPixelRatio() }
        },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            varying float vAlpha;
            uniform float time;
            uniform float pixelRatio;
            
            void main() {
                vColor = color;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                float dist = length(position.xyz);
                vAlpha = smoothstep(50.0, 10.0, dist) * 0.8 + 0.2;
                gl_PointSize = size * pixelRatio * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.0, d) * vAlpha;
                vec3 glow = vColor * 1.5;
                gl_FragColor = vec4(mix(vColor, glow, smoothstep(0.3, 0.0, d)), alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    galaxy = new THREE.Points(geometry, material);
    galaxy.userData.velocities = velocities;
    scene.add(galaxy);

    document.getElementById('particle-count').textContent = `Particles: ${PARTICLE_COUNT.toLocaleString()}`;
}

function createStarfield() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);

    for (let i = 0; i < STAR_COUNT; i++) {
        const i3 = i * 3;
        const radius = 200 + Math.random() * 800;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i3 + 2] = radius * Math.cos(phi);
        sizes[i] = Math.random() * 1.5 + 0.3;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            pixelRatio: { value: renderer.getPixelRatio() }
        },
        vertexShader: `
            attribute float size;
            uniform float time;
            uniform float pixelRatio;
            varying float vAlpha;
            
            void main() {
                vAlpha = 0.3 + 0.7 * abs(sin(time * 2.0 + position.x * 0.01));
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * pixelRatio * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying float vAlpha;
            
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.0, d) * vAlpha;
                gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    stars = new THREE.Points(geometry, material);
    scene.add(stars);
}

function createNebula() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(500 * 3);
    const colors = new Float32Array(500 * 3);
    const sizes = new Float32Array(500);

    const nebulaColors = [
        new THREE.Color(0x7b68ee),
        new THREE.Color(0xff69b4),
        new THREE.Color(0x00bfff)
    ];

    for (let i = 0; i < 500; i++) {
        const i3 = i * 3;
        const radius = 30 + Math.random() * 60;
        const angle = Math.random() * Math.PI * 2;
        const height = (Math.random() - 0.5) * 20;

        positions[i3] = Math.cos(angle) * radius;
        positions[i3 + 1] = height;
        positions[i3 + 2] = Math.sin(angle) * radius;

        const color = nebulaColors[Math.floor(Math.random() * nebulaColors.length)];
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;

        sizes[i] = 5 + Math.random() * 15;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 } },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            uniform float time;
            
            void main() {
                vColor = color;
                vec3 pos = position;
                pos.y += sin(time * 0.5 + position.x * 0.1) * 2.0;
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = size * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.0, d) * 0.15;
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const nebula = new THREE.Points(geometry, material);
    nebula.userData.isNebula = true;
    scene.add(nebula);
}

function onMouseMove(event) {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    mouseXWorld = mouseX * 50;
    mouseYWorld = mouseY * 30;
}

function onClick(event) {
    createSupernova(mouseXWorld, 0, mouseYWorld);
}

function createSupernova(x, y, z) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(200 * 3);
    const velocities = [];
    const colors = new Float32Array(200 * 3);
    const sizes = new Float32Array(200);

    const baseColor = new THREE.Color().setHSL(Math.random(), 0.8, 0.6);

    for (let i = 0; i < 200; i++) {
        const i3 = i * 3;
        positions[i3] = x;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 0.5 + Math.random() * 2;

        velocities.push({
            x: Math.sin(phi) * Math.cos(theta) * speed,
            y: Math.sin(phi) * Math.sin(theta) * speed * 0.3,
            z: Math.cos(phi) * speed
        });

        const color = baseColor.clone();
        color.offsetHSL(Math.random() * 0.1 - 0.05, 0, Math.random() * 0.2);
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;

        sizes[i] = 1 + Math.random() * 3;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 } },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            uniform float time;
            
            void main() {
                vColor = color;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (200.0 / -mvPosition.z) * max(0.0, 1.0 - time * 0.5);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.0, d);
                gl_FragColor = vec4(vColor * 2.0, alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const supernova = new THREE.Points(geometry, material);
    supernova.userData.velocities = velocities;
    supernova.userData.life = 1;
    supernova.userData.isSupernova = true;
    scene.add(supernova);

    setTimeout(() => {
        scene.remove(supernova);
        geometry.dispose();
        material.dispose();
    }, 3000);
}

function onWheel(event) {
    camera.position.z += event.deltaY * 0.05;
    camera.position.z = Math.max(30, Math.min(300, camera.position.z));
}

function onKeyDown(event) {
    if (event.code === 'Space') {
        event.preventDefault();
        isRotating = !isRotating;
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    time += 0.016;

    targetX += (mouseX * 0.5 - targetX) * 0.02;
    targetY += (mouseY * 0.3 - targetY) * 0.02;

    if (galaxy) {
        galaxy.material.uniforms.time.value = time;

        if (isRotating) {
            galaxy.rotation.y += ROTATION_SPEED;
        }

        galaxy.rotation.x += (targetY * 0.3 - galaxy.rotation.x) * 0.02;

        const positions = galaxy.geometry.attributes.position.array;
        const velocities = galaxy.userData.velocities;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const i3 = i * 3;
            const x = positions[i3];
            const z = positions[i3 + 2];
            const dist = Math.sqrt(x * x + z * z);

            const gravityX = (mouseXWorld - x) * 0.0001;
            const gravityZ = (mouseYWorld - z) * 0.0001;

            velocities[i3] += gravityX;
            velocities[i3 + 2] += gravityZ;

            velocities[i3] *= 0.99;
            velocities[i3 + 2] *= 0.99;

            positions[i3] += velocities[i3];
            positions[i3 + 2] += velocities[i3 + 2];
        }

        galaxy.geometry.attributes.position.needsUpdate = true;
    }

    if (stars) {
        stars.material.uniforms.time.value = time;
        if (isRotating) {
            stars.rotation.y += ROTATION_SPEED * 0.1;
        }
    }

    scene.children.forEach(child => {
        if (child.userData.isNebula) {
            child.material.uniforms.time.value = time;
            if (isRotating) child.rotation.y += ROTATION_SPEED * 0.2;
        }
        if (child.userData.isSupernova) {
            child.material.uniforms.time.value += 0.016;
            child.userData.life -= 0.005;

            const positions = child.geometry.attributes.position.array;
            const velocities = child.userData.velocities;

            for (let i = 0; i < velocities.length; i++) {
                const i3 = i * 3;
                positions[i3] += velocities[i].x;
                positions[i3 + 1] += velocities[i].y;
                positions[i3 + 2] += velocities[i].z;

                velocities[i].x *= 0.98;
                velocities[i].y *= 0.98;
                velocities[i].z *= 0.98;
            }
            child.geometry.attributes.position.needsUpdate = true;
        }
    });

    camera.position.x += (targetX * 15 - camera.position.x) * 0.02;
    camera.lookAt(0, 0, 0);

    const fps = Math.round(1000 / 16.67);
    document.getElementById('fps').textContent = `FPS: ${fps}`;

    renderer.render(scene, camera);
}

init();