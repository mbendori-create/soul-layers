// MeshStandardMaterial as three.js r147 computed it, for WebGPURenderer 0.188. The new one adds light that bounces more than once on a rough surface, which makes the shade lighter and greyer.
//   import { OldStandardMaterial } from './old-standard.js';   new OldStandardMaterial( { color, roughness, metalness, map, ... } )
// For lights (point, spot, directional, ambient, hemisphere) and all maps of colour, normal and roughness. NOT for environment maps, light maps or MeshPhysicalMaterial extras: these are left out here.
import * as THREE from 'three/webgpu';
import { BRDF_GGX, diffuseContribution, normalView, roughness, specularColorBlended, specularF90 } from 'three/tsl';
class OldStandard extends THREE.LightingModel {
  direct( { lightDirection, lightColor, reflectedLight } ) { const light = normalView.dot( lightDirection ).clamp().mul( lightColor );
    reflectedLight.directDiffuse.addAssign( light.mul( diffuseContribution ).div( Math.PI ) ); reflectedLight.directSpecular.addAssign( light.mul( BRDF_GGX( { lightDirection, f0: specularColorBlended, f90: specularF90, roughness } ) ) ); }
  indirect( { context } ) { context.reflectedLight.indirectDiffuse.addAssign( context.irradiance.mul( diffuseContribution ).div( Math.PI ) ); }
}
export class OldStandardMaterial extends THREE.MeshStandardNodeMaterial { setupLightingModel() { return new OldStandard(); } }
