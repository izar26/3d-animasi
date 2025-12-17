import './style.css'
import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';

// --- KONFIGURASI ---
const config = {
    particleCount: 8000,
    debrisCount: 200,
    heartCount: 500,
    totalSlots: 100,
    availableFiles: 5,
    totalDuration: 60, // 1 Menit
};

// --- 1. SETUP ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x100515, 0.0005);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 10000);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 2.5;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

renderer.domElement.style.position = 'fixed';
renderer.domElement.style.top = '0';
renderer.domElement.style.left = '0';
renderer.domElement.style.zIndex = '-1';

// --- 2. UI ---
const overlay = document.createElement('div');
overlay.id = 'overlay';
overlay.innerHTML = `
    <h1 style="font-size: 5rem; margin: 0; text-shadow: 0 0 60px #ff69b4; font-weight: 900;">YENI</h1>
    <p style="letter-spacing: 4px; opacity: 0.8; margin-bottom: 40px;">Every Frame Tells the Story of Your Beauty</p>
    <button id="start-btn">START</button>
`;
document.body.appendChild(overlay);
overlay.style.cssText = `position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: white; z-index: 100; font-family: sans-serif; pointer-events: none; width: 100%;`;

const startBtn = document.getElementById('start-btn');
startBtn.style.cssText = `padding: 20px 60px; background: transparent; color: #fff; border: 4px solid #ff69b4; font-weight: 900; font-size: 1.5rem; cursor: pointer; pointer-events: auto; letter-spacing: 3px; transition: 0.3s; box-shadow: 0 0 20px rgba(255, 105, 180, 0.3);`;
startBtn.addEventListener('mouseenter', () => { startBtn.style.background = '#ff69b4'; startBtn.style.boxShadow = '0 0 60px #ff69b4'; });
startBtn.addEventListener('mouseleave', () => { startBtn.style.background = 'transparent'; startBtn.style.boxShadow = '0 0 20px rgba(255, 105, 180, 0.3)'; });

// --- 3. POST-PROCESSING ---
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth/1.5, window.innerHeight/1.5), 1.5, 0.4, 0.85);
bloomPass.threshold = 0.8; bloomPass.strength = 0.7; bloomPass.radius = 0.3;
const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// --- 4. LIGHTING ---
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const cameraLight = new THREE.PointLight(0xffeebb, 2.5, 400);
cameraLight.position.set(0, 0, -10);
camera.add(cameraLight); 
const blueLight = new THREE.DirectionalLight(0x00ffff, 1);
blueLight.position.set(0, -1, 1);
scene.add(blueLight);

// --- 5. BACKGROUND ELEMENTS ---
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(config.particleCount * 3);
for(let i=0; i<config.particleCount; i++) { starPos[i*3]=(Math.random()-0.5)*3000; starPos[i*3+1]=(Math.random()-0.5)*3000; starPos[i*3+2]=(Math.random()-0.5)*3000; }
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMesh = new THREE.Points(starGeo, new THREE.PointsMaterial({color:0xffffff, size:0.8, transparent:true, opacity:0.8}));
scene.add(starMesh);

const heartGroup = new THREE.Group();
const heartShape = new THREE.Shape(); heartShape.moveTo(25,25); heartShape.bezierCurveTo(25,25,20,0,0,0); heartShape.bezierCurveTo(-30,0,-30,35,-30,35); heartShape.bezierCurveTo(-30,55,-10,77,25,95); heartShape.bezierCurveTo(60,77,80,55,80,35); heartShape.bezierCurveTo(80,35,80,0,50,0); heartShape.bezierCurveTo(35,0,25,25,25,25);
const heartGeo = new THREE.ShapeGeometry(heartShape);
const heartMat = new THREE.MeshBasicMaterial({ color: 0xff69b4, side: THREE.DoubleSide, transparent: true, opacity: 0.6 }); 
for (let i = 0; i < config.heartCount; i++) {
    const mesh = new THREE.Mesh(heartGeo, heartMat);
    mesh.position.set((Math.random()-0.5)*2500, (Math.random()-0.5)*2500, (Math.random()-0.5)*2500);
    mesh.rotation.set(Math.random(), Math.random(), Math.random()); mesh.scale.setScalar(Math.random()*0.1+0.05);
    heartGroup.add(mesh);
}
scene.add(heartGroup);

const fireworks = [];
function explode(posVec, count=50, size=1.5, color=null) {
    const geo=new THREE.BufferGeometry(); const pos=new Float32Array(count*3); const vels=[];
    if(!color) color=new THREE.Color().setHSL(Math.random()*0.1+0.8,1,0.6);
    for(let i=0; i<count; i++) {
        pos[i*3]=posVec.x; pos[i*3+1]=posVec.y; pos[i*3+2]=posVec.z;
        const spd=Math.random()*3+2; const phi=Math.acos(2*Math.random()-1); const theta=Math.random()*Math.PI*2;
        vels.push({x:spd*Math.sin(phi)*Math.cos(theta), y:spd*Math.sin(phi)*Math.sin(theta), z:spd*Math.cos(phi)});
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({size:size, color:color, blending:THREE.AdditiveBlending, transparent:true})));
    fireworks.push({mesh:scene.children[scene.children.length-1], vels:vels, age:0});
}

// --- 6. GENERASI FOTO & JALUR ---
const photoGroup = new THREE.Group();
const textureLoader = new THREE.TextureLoader();
let curvePoints = [];
const photos = [];

function createNumberTexture(num) {
    const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=768; const ctx=canvas.getContext('2d');
    const grd=ctx.createLinearGradient(0,0,0,768); grd.addColorStop(0,"#ff69b4"); grd.addColorStop(1,"#aa00aa");
    ctx.fillStyle=grd; ctx.fillRect(0,0,512,768); ctx.fillStyle='#fff'; ctx.font='bold 200px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(num, 256,384); return new THREE.CanvasTexture(canvas);
}

for (let i = 0; i < config.totalSlots; i++) {
    const idx = (i % config.availableFiles) + 1;
    
    // [SAFETY] Pastikan flipY default (true) agar gambar tegak
    const defaultTex = createNumberTexture(idx); 
    const mat = new THREE.MeshPhongMaterial({ map: defaultTex, side: THREE.DoubleSide, shininess: 50 });

    textureLoader.load(`/${idx}.jpg`, (loadedTex) => { 
        // loadedTex.flipY = false; // JANGAN DIAKTIFKAN. Biarkan default.
        mat.map = loadedTex; 
        mat.needsUpdate = true; 
    });

    const meshFront = new THREE.Mesh(new THREE.PlaneGeometry(24, 32), mat);
    meshFront.position.z = 0.2; 
    
    const meshBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 32), mat);
    meshBack.position.z = -0.2;
    meshBack.rotation.y = Math.PI; 
    
    const border = new THREE.Mesh(new THREE.BoxGeometry(26, 34, 0.3), new THREE.MeshBasicMaterial({ color: 0xff1493 }));
    const photoFrame = new THREE.Group();
    photoFrame.add(meshFront); photoFrame.add(meshBack); photoFrame.add(border);

    let x, y, z;
    if (i < 30) { x=Math.sin(i*0.4)*60; y=400*(1-(i/30)); z=i*50; } 
    else if (i < 60) { const pp=(i-30)/30; x=Math.sin(pp*Math.PI*4)*250; y=Math.cos(pp*Math.PI*2)*100; z=1500+(i-30)*40; } 
    else if (i < 90) { const pp=(i-60)/30; x=Math.cos(pp*Math.PI*2)*150; y=pp*900; z=2700+(i-60)*30; } 
    else { const pp=(i-90)/10; const ang=pp*Math.PI; const tr=500; x=150+Math.cos(ang)*tr; z=3600-Math.sin(ang)*tr; y=900-(pp*600); }
    
    const photoPos = new THREE.Vector3(x, y, z);
    photoFrame.position.copy(photoPos);

    // [FIX UTAMA: LOCK VERTICAL]
    // Kita paksa target lihat sejajar mata (y sama dengan posisi foto). 
    // Ini mencegah foto menunduk/mendongak yg bikin pusing orientasi.
    const lookTarget = new THREE.Vector3(0, y, z+(i<90?200:-200)); 
    
    photoFrame.lookAt(lookTarget);
    photoFrame.rotation.y += Math.PI; // Putar 180 agar menghadap kamera

    const direction = new THREE.Vector3().subVectors(lookTarget, photoPos).normalize();
    const flyByPoint = photoPos.clone().add(direction.multiplyScalar(35));

    photoGroup.add(photoFrame);
    photos.push(photoFrame);
    curvePoints.push(flyByPoint);
}
scene.add(photoGroup);

const curve = new THREE.CatmullRomCurve3(curvePoints);
curve.tension = 0.8; curve.closed = false;

// --- 7. FINALE SETUP ---
const finaleGroup = new THREE.Group();
finaleGroup.visible = false; 

const lastPoint = curvePoints[curvePoints.length - 1];
const finalePos = lastPoint.clone().add(new THREE.Vector3(0, 0, 500)); 
finaleGroup.position.copy(finalePos);

const finaleTex = textureLoader.load('/1.jpg'); 
const finaleMat = new THREE.MeshPhongMaterial({ map: finaleTex, side: THREE.DoubleSide, shininess: 80 });
const finaleMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), finaleMat); 
const finaleBorder = new THREE.Mesh(new THREE.BoxGeometry(64, 84, 2), new THREE.MeshBasicMaterial({ color: 0xff1493 }));
finaleBorder.position.z = -1;
finaleGroup.add(finaleMesh);
finaleGroup.add(finaleBorder);

const fontLoader = new FontLoader();
fontLoader.load('/fonts/helvetiker_regular.typeface.json', (font) => {
    const textGeo = new TextGeometry('YOU ARE MY UNIVERSE', {
        font: font, size: 8, height: 2, curveSegments: 12,
        bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelOffset: 0, bevelSegments: 5
    });
    textGeo.computeBoundingBox();
    const centerOffset = - 0.5 * ( textGeo.boundingBox.max.x - textGeo.boundingBox.min.x );
    const textMat = new THREE.MeshPhongMaterial({ color: 0xff69b4, emissive: 0x550055 });
    const textMesh = new THREE.Mesh(textGeo, textMat);
    textMesh.position.set(centerOffset, 50, 0); 
    finaleGroup.add(textMesh);
});
scene.add(finaleGroup);

// --- 8. ANIMASI & TIMELINE ---
let isFlying = false;
const animData = { progress: 0 }; 
let lastIndexPassed = -1;

const mainTimeline = gsap.timeline({ paused: true });

startBtn.addEventListener('click', () => {
    mainTimeline.play();
});

// URUTAN TIMELINE
mainTimeline.addLabel('start');
mainTimeline.to('#overlay', { scale: 1.5, opacity: 0, filter: 'blur(20px)', duration: 1.5, pointerEvents: 'none' }, 'start');

// Animasi Spin 360 (Aman karena sudah Lock Vertical)
photos.forEach(photo => {
    mainTimeline.to(photo.rotation, { y: photo.rotation.y + (Math.PI * 2), duration: 1.5, ease: "power2.inOut" }, 'start');
});

// Perjalanan Inti
mainTimeline.to(animData, {
    progress: 1, duration: config.totalDuration, ease: "power1.inOut",
    onStart: () => { isFlying = true; },
    onComplete: () => { isFlying = false; }
}, 'start+=0.5');

// Masuk ke Finale
mainTimeline.addLabel('finale');
const finaleViewPos = finalePos.clone().add(new THREE.Vector3(0, 20, 180));
mainTimeline.to(camera.position, {
    x: finaleViewPos.x, y: finaleViewPos.y, z: finaleViewPos.z,
    duration: 3, ease: "power2.inOut",
    onUpdate: () => camera.lookAt(finalePos)
}, 'finale');

mainTimeline.call(() => { finaleGroup.visible = true; }, null, 'finale+=1');
mainTimeline.fromTo(finaleGroup.scale, {x:0,y:0,z:0}, {x:1,y:1,z:1, duration: 2.5, ease: "elastic.out(1, 0.5)"}, 'finale+=1');

mainTimeline.call(() => {
    explode(finalePos, 300, 3, new THREE.Color(0xff1493)); 
    explode(finalePos, 300, 2, new THREE.Color(0xff69b4));
}, null, 'finale+=1.5');

mainTimeline.to({}, { duration: 5 });
mainTimeline.call(showRestartUI);

function showRestartUI() {
    startBtn.style.pointerEvents = 'auto'; startBtn.innerText = "RESTART RIDE";
    gsap.to('#overlay', { opacity: 1, filter: 'blur(0px)', duration: 1 });
    startBtn.onclick = () => location.reload();
}

// --- 9. LOOP ---
const clock = new THREE.Clock();
const lookAtTarget = new THREE.Vector3();

function animate() {
    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    starMesh.rotation.z = elapsed * 0.02;
    heartGroup.rotation.y = elapsed * 0.05;

    if (isFlying) {
        const currentPos = curve.getPointAt(animData.progress);
        camera.position.copy(currentPos);
        
        const lookAtT = Math.min(animData.progress + 0.005, 1.0);
        curve.getPointAt(lookAtT, lookAtTarget);
        camera.lookAt(lookAtTarget);

        // [FIX UTAMA: NO CAMERA ROLL]
        // Saya hapus rotasi Z kamera (efek miring) sepenuhnya.
        // Ini menjamin kamera SELALU tegak lurus (Horizon rata).
        // camera.rotation.z = ... (DIHAPUS)

        const currentIndex = Math.floor(animData.progress * (config.totalSlots - 1));
        if (currentIndex > lastIndexPassed) {
            const target = photos[currentIndex];
            explode(target.position);
            lastIndexPassed = currentIndex;
        }
    } else if (!mainTimeline.isActive()) {
         if(curvePoints.length>0) {
             const startPos = curvePoints[0].clone().add(new THREE.Vector3(0,50,-100));
             camera.position.lerp(startPos, 0.05); camera.lookAt(curvePoints[3]);
         }
    }

    for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i]; fw.age += delta; const pos = fw.mesh.geometry.attributes.position.array;
        for (let j = 0; j < fw.vels.length; j++) {
            pos[j*3]+=fw.vels[j].x; pos[j*3+1]+=fw.vels[j].y; pos[j*3+2]+=fw.vels[j].z; fw.vels[j].y-=0.05; fw.vels[j].x*=0.99; fw.vels[j].z*=0.99;
        }
        fw.mesh.geometry.attributes.position.needsUpdate = true; fw.mesh.material.opacity = 1 - (fw.age / 2.5);
        if (fw.age > 2.5) { scene.remove(fw.mesh); fireworks.splice(i, 1); }
    }

    composer.render();
    requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

animate();