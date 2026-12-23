import * as THREE from 'three/webgpu';
import { Fn, instancedArray, instanceIndex, uniform, hash, vec3, sin, cos, mix, normalLocal, positionLocal, float } from 'three/tsl';
const N = 4000, speed = document.getElementById('speed'), dt = uniform(0);
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: location.hash.includes('webgl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x101018);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100); camera.position.set(0, 3, 9); camera.lookAt(0, 0, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 2)); const sun = new THREE.DirectionalLight(0xffeecc, 3); sun.position.set(3, 5, 4); scene.add(sun);
const place = instancedArray(N, 'vec4');
const start = Fn(() => { place.element(instanceIndex).assign(vec3(hash(instanceIndex).mul(6.283), hash(instanceIndex.add(5000)).mul(3).add(1.2), hash(instanceIndex.add(9000)).sub(.5).mul(3)).toVec4(hash(instanceIndex.add(20000)))); })().compute(N);
const move = Fn(() => { const p = place.element(instanceIndex); p.x.addAssign(dt.mul(p.w.add(.3)).div(p.y)); })().compute(N);
const material = new THREE.MeshStandardNodeMaterial({ roughness: .4, metalness: .2 }), q = place.toAttribute();
material.positionNode = positionLocal.mul(float(.05).add(q.w.mul(.05))).add(vec3(cos(q.x).mul(q.y), q.z.add(sin(q.x.mul(3)).mul(.2)), sin(q.x).mul(q.y)));
material.colorNode = mix(vec3(.95, .35, .2), vec3(.2, .55, .95), q.w);
const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, N); cubes.frustumCulled = false; scene.add(cubes);
let last = 0, clock = 0;
function frame(now) { const d = Math.min(.05, (now - last) / 1000); last = now; dt.value = d * speed.value; clock += dt.value; renderer.compute(move); camera.position.x = Math.sin(clock * .1) * 2; camera.lookAt(0, 0, 0); renderer.render(scene, camera); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
await0();
async function await0() { await renderer.init(); renderer.compute(start); renderer.setAnimationLoop(frame); }
