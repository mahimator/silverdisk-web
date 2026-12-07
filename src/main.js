import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const stories = [
  {category:'BRAND + DIGITAL EXPERIENCE',title:'Helped the Lalvanis reach more clients, sell more clothes and weave more happiness.',quote:'SilverDisk understood our little world and helped us show it to a much bigger one.',name:'The Lalvanis',lede:'A family-run clothing business, ready for its next chapter.',challenge:'A loyal customer base and beautiful products, but an identity and digital presence that did not reflect the quality of the business.',work:'We brought the visual identity together, clarified the brand voice and created a more welcoming digital storefront that made browsing and getting in touch easier.',impact:'A more recognisable brand, a clearer path from discovery to enquiry, and a business better equipped to reach customers beyond its neighbourhood.',art:'art-fashion'},
  {category:'DIGITAL SYSTEMS + AUTOMATION',title:'Gave a growing team more time for the work that actually moves them forward.',quote:'The little things that used to take hours now happen quietly in the background.',name:'Northstar Collective',lede:'A small team with big ambitions and too many repetitive tasks.',challenge:'Disconnected tools and manual processes were slowing down everyday operations and making information difficult to trust.',work:'We mapped the workflow, built a simple connected system and automated the repetitive handoffs without making the team learn a complicated new tool.',impact:'Less time spent chasing information, fewer avoidable errors and more space for the team to focus on customers.',art:'art-systems'},
  {category:'BRAND IDENTITY + WEB',title:'Turned a good idea into a confident brand people could understand at a glance.',quote:'For the first time, everything finally feels like it belongs to the same business.',name:'Form & Field',lede:'An emerging business with a strong product and an unclear story.',challenge:'The business had outgrown its early identity. Its website, communication and visual language felt like separate pieces.',work:'We developed a clear positioning, a flexible identity system and a responsive website that carried the same story from the first impression to the enquiry.',impact:'A consistent brand experience that makes the offer easier to understand and gives the business a stronger foundation to grow.',art:'art-form'}
];

let activeStory = 0;
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];

// Three.js hero object: deliberately simple geometry, isolated so a GLTF hard-drive model can replace it later.
const canvas = $('#disk-canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0, 9);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
scene.add(new THREE.AmbientLight(0xffffff, 1.6));
const keyLight = new THREE.DirectionalLight(0xe9edf4, 3.2); keyLight.position.set(4,5,7); scene.add(keyLight);
const rimLight = new THREE.PointLight(0x7f9bb8, 26, 18); rimLight.position.set(-4,1,2); scene.add(rimLight);
const diskGroup = new THREE.Group(); scene.add(diskGroup);
const metal = new THREE.MeshStandardMaterial({color:0x8d929b,metalness:.88,roughness:.28});
const darkMetal = new THREE.MeshStandardMaterial({color:0x252a32,metalness:.8,roughness:.36});
const platterMat = new THREE.MeshStandardMaterial({color:0x15191f,metalness:.72,roughness:.23});
const body = new THREE.Mesh(new THREE.BoxGeometry(4.5,.34,3.15), metal); body.position.z=-.28; diskGroup.add(body);
const base = new THREE.Mesh(new THREE.BoxGeometry(4.35,.08,3.0), darkMetal); base.position.set(0,-.19,-.28); diskGroup.add(base);
const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.22,1.22,.075,96), platterMat); platter.rotation.x=0; platter.position.set(-.15,.22,-.18); diskGroup.add(platter);
const labelCanvas=document.createElement('canvas'); labelCanvas.width=1024; labelCanvas.height=1024;
const ctx=labelCanvas.getContext('2d'); ctx.fillStyle='#171b22';ctx.fillRect(0,0,1024,1024);
for(let r=280;r<490;r+=12){ctx.beginPath();ctx.arc(512,512,r,0,Math.PI*2);ctx.strokeStyle='rgba(210,220,230,.16)';ctx.lineWidth=3;ctx.stroke();}
ctx.fillStyle='#d9e0e8';ctx.font='600 84px Manrope, sans-serif';ctx.textAlign='center';ctx.fillText('SilverDisk',512,540);
ctx.fillStyle='#8894a4';ctx.font='28px DM Mono, monospace';ctx.fillText('SIDE A  ·  33⅓ RPM',512,595);
const labelTexture=new THREE.CanvasTexture(labelCanvas); labelTexture.colorSpace=THREE.SRGBColorSpace;
const label=new THREE.Mesh(new THREE.CircleGeometry(1.205,96),new THREE.MeshStandardMaterial({map:labelTexture,metalness:.28,roughness:.42}));
label.rotation.x=-Math.PI/2; label.position.set(-.15,.265,-.18); diskGroup.add(label);
const spindle=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.12,32),metal);spindle.rotation.x=0;spindle.position.set(-.15,.31,-.18);diskGroup.add(spindle);
// Open-drive details and read arm.
const armPivot=new THREE.Group();armPivot.position.set(1.55,.23,.92);diskGroup.add(armPivot);
const arm=new THREE.Mesh(new THREE.BoxGeometry(1.38,.075,.12),metal);arm.position.set(-.48,0,-.12);arm.rotation.y=-.3;armPivot.add(arm);
const head=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.2),darkMetal);head.position.set(-1.08,-.01,-.31);armPivot.add(head);
const screwGeo=new THREE.CylinderGeometry(.055,.055,.04,24);
[[-1.95,.22,-1.25],[1.95,.22,-1.25],[-1.95,.22,1.22],[1.95,.22,1.22]].forEach(p=>{const s=new THREE.Mesh(screwGeo,metal);s.rotation.x=0;s.position.set(...p);diskGroup.add(s);});
diskGroup.rotation.set(.62,-.48,-.12);
diskGroup.scale.setScalar(1.28);
let dragging=false, lastX=0,lastY=0, velocity=0, introDone=false;
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas); resize();
const intro=gsap.timeline({delay:.25,onComplete:()=>{introDone=true;$('#disk-hint').classList.add('visible');}});
diskGroup.scale.setScalar(.12);diskGroup.position.set(0,-.25,0);
intro.to(diskGroup.scale,{x:1.28,y:1.28,z:1.28,duration:1.55,ease:'expo.out'},0)
 .to(diskGroup.position,{y:0,z:0,duration:1.65,ease:'power3.out'},0)
 .fromTo(camera.position,{z:4.1},{z:9,duration:2.2,ease:'power3.out'},0)
 .fromTo(diskGroup.rotation,{x:1.35,y:-.2,z:.2},{x:.62,y:-.48,z:-.12,duration:2.2,ease:'power3.out'},0);
canvas.addEventListener('pointerdown',e=>{if(!introDone)return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.classList.add('grabbing');});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;diskGroup.rotation.y+=dx*.009;diskGroup.rotation.x+=dy*.006;velocity=dx*.0007;lastX=e.clientX;lastY=e.clientY;});
const stopDrag=()=>{dragging=false;canvas.classList.remove('grabbing');};canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
canvas.addEventListener('wheel',e=>{if(introDone)velocity+=e.deltaY*.000015},{passive:true});
function animate(){requestAnimationFrame(animate);if(!dragging){diskGroup.rotation.y+=.002+velocity;velocity*=.94;}platter.rotation.y+=.009;label.rotation.y=platter.rotation.y;renderer.render(scene,camera);}animate();

// Scroll choreography: a fast, self-contained tunnel sequence that does not hijack native scrolling.
gsap.timeline({scrollTrigger:{trigger:'.tunnel-section',start:'top 72%',toggleActions:'play none reverse reverse'}})
 .fromTo('.tunnel-rings',{scale:.18,rotate:0,opacity:0},{scale:1.45,rotate:150,opacity:.9,duration:1.35,ease:'power3.inOut'},0)
 .fromTo('.tunnel-project',{z:1200,scale:.18,opacity:0,filter:'blur(22px)'},{z:-1050,scale:1.35,opacity:1,filter:'blur(0px)',duration:1.25,stagger:.07,ease:'power4.in'},0)
 .fromTo('.tunnel-grid',{opacity:0},{opacity:.5,duration:1.1,ease:'power2.out'},0)
 .fromTo('.tunnel-content',{y:50,opacity:0},{y:0,opacity:1,duration:.8,ease:'power3.out'},.42)
 .fromTo('.tunnel-progress span',{scaleX:.05},{scaleX:1,duration:1.25,ease:'power2.inOut'},0);
gsap.timeline({scrollTrigger:{trigger:'.services',start:'top bottom',end:'top top',scrub:0.8}})
 .fromTo('.section-wipe',{clipPath:'inset(100% 0 0 0)',opacity:1},{clipPath:'inset(0% 0 0 0)',ease:'none'},0)
 .to('.section-wipe',{opacity:0,ease:'none'},.62);
gsap.from('.stories-heading',{y:60,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.stories',start:'top 72%'}});
gsap.from('.service-card',{y:70,opacity:0,stagger:.14,duration:.9,ease:'power3.out',scrollTrigger:{trigger:'.service-grid',start:'top 78%'}});
gsap.from('.contact-content',{y:65,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.contact',start:'top 75%'}});

// Story carousel and detail modal.
function renderStory(index){activeStory=(index+stories.length)%stories.length;const s=stories[activeStory];const left=stories[(activeStory+stories.length-1)%stories.length];const right=stories[(activeStory+1)%stories.length];$('#side-left-title').textContent=left.name.toUpperCase();$('#side-right-title').textContent=right.name.toUpperCase();gsap.fromTo('.story-card-wrap',{rotationY:activeStory%2?10:-10,x:activeStory%2?24:-24},{rotationY:0,x:0,duration:.65,ease:'power3.out'});$('#story-category').textContent=s.category;$('#story-title').textContent=s.title;$('#story-quote').textContent=s.quote;$('#story-count').textContent=`0${activeStory+1} / 0${stories.length}`;const art=$('.story-art');art.className='story-art '+s.art;$('.art-label').innerHTML=s.name.toUpperCase()+'<br><small>CLIENT STORY</small>';$$('#carousel-dots button').forEach((b,i)=>b.classList.toggle('active',i===activeStory));}
function openStory(){const s=stories[activeStory];$('#modal-kicker').textContent=`CASE STUDY / 00${activeStory+1}`;$('#modal-title').textContent=s.name;$('#modal-lede').textContent=s.lede;$('#modal-challenge').textContent=s.challenge;$('#modal-work').textContent=s.work;$('#modal-impact').textContent=s.impact;$('#modal-quote').textContent='“'+s.quote+'”';$('#story-modal').classList.add('open');$('#story-modal').setAttribute('aria-hidden','false');document.body.classList.add('modal-open');}
function closeStory(){$('#story-modal').classList.remove('open');$('#story-modal').setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');}
$('.prev').addEventListener('click',()=>renderStory(activeStory-1));$('.next').addEventListener('click',()=>renderStory(activeStory+1));
$$('#carousel-dots button').forEach((b,i)=>b.addEventListener('click',()=>renderStory(i)));
$('.story-open').addEventListener('click',openStory);$('.modal-close').addEventListener('click',closeStory);$('.modal-backdrop').addEventListener('click',closeStory);
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeStory();if(e.key==='ArrowRight'&&!$('#story-modal').classList.contains('open'))renderStory(activeStory+1);if(e.key==='ArrowLeft'&&!$('#story-modal').classList.contains('open'))renderStory(activeStory-1);});
let touchStart=0;$('#story-card-wrap').addEventListener('touchstart',e=>touchStart=e.touches[0].clientX,{passive:true});$('#story-card-wrap').addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-touchStart;if(Math.abs(d)>45)renderStory(activeStory+(d<0?1:-1));},{passive:true});

// Netlify Forms: the static HTML form is detected during deploy and accepts URL-encoded submissions.
const contactForm = $('#contact-form');
contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = contactForm.querySelector('button[type="submit"]');
  const status = $('#form-status');
  submit.disabled = true;
  status.textContent = 'SENDING YOUR NOTE…';
  try {
    const payload = new URLSearchParams(new FormData(contactForm));
    const response = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: payload.toString() });
    if (!response.ok) throw new Error('Submission failed');
    contactForm.reset();
    status.textContent = 'THANK YOU. YOUR NOTE IS ON ITS WAY.';
  } catch (error) {
    status.textContent = 'COULDN’T SEND THAT. PLEASE EMAIL HELLO@SILVERDISK.STUDIO.';
  } finally {
    submit.disabled = false;
  }
});

// Small-screen navigation.
const menu=$('.menu-toggle');menu.addEventListener('click',()=>{document.querySelector('.site-header').classList.toggle('menu-open');menu.setAttribute('aria-expanded',document.querySelector('.site-header').classList.contains('menu-open'));});
$$('.site-header nav a').forEach(a=>a.addEventListener('click',()=>document.querySelector('.site-header').classList.remove('menu-open')));

// Reduced motion: preserve content and controls, remove decorative scroll choreography.
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  intro.progress(1);
  introDone = true;
  gsap.globalTimeline.timeScale(1);
  ScrollTrigger.getAll().forEach(trigger => trigger.disable(false));
  $('#disk-hint').classList.add('visible');
}
renderStory(0);
