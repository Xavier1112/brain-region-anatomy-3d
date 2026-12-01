const groups = [
  ['大脑各叶', ['frontal_lobe','parietal_lobe','temporal_lobe','occipital_lobe','insula']],
  ['皮层沟回', ['insular_circular_sulcus','precentral_gyrus','postcentral_gyrus','central_sulcus','subcentral_gyrus','lateral_sulcus','calcarine_sulcus','calcarine_cortex','inferior_frontal_gyrus','superior_temporal_gyrus','transverse_temporal_gyri','angular_gyrus','cortical_sulci']],
  ['边缘系统', ['hippocampus','amygdala','cingulate_gyrus','parahippocampal_gyrus','entorhinal_cortex','fornix','mammillary_body']],
  ['间脑与基底节', ['thalamus','hypothalamus','caudate','putamen','globus_pallidus','nucleus_accumbens','lateral_geniculate','medial_geniculate']],
  ['脑干与小脑', ['cerebellum','midbrain','pons','medulla','superior_colliculus','inferior_colliculus','substantia_nigra']],
  ['脑室与白质通路', ['corpus_callosum','lateral_ventricle','third_ventricle','fourth_ventricle','optic_chiasm','optic_tract','cerebral_white_matter']]
];
const colors={
  frontal_lobe:'#da967c',parietal_lobe:'#85b4a4',temporal_lobe:'#d9b777',occipital_lobe:'#a398bd',
  precentral_gyrus:'#d78271',postcentral_gyrus:'#74a9ae',central_sulcus:'#a38987',subcentral_gyrus:'#c3978b',lateral_sulcus:'#a89c89',cortical_sulci:'#a49791',cerebral_white_matter:'#d3cbba',
  inferior_frontal_gyrus:'#df9d82',superior_temporal_gyrus:'#d5b179',transverse_temporal_gyri:'#caa66b',angular_gyrus:'#8dbbaa',calcarine_sulcus:'#9288a9',
  hippocampus:'#deaa75',amygdala:'#c88389',cingulate_gyrus:'#b2bea0',parahippocampal_gyrus:'#cea070',fornix:'#cfbc9c',mammillary_body:'#c09c78',
  thalamus:'#ad9cc3',hypothalamus:'#b394a0',caudate:'#d69d94',putamen:'#a0b5a8',globus_pallidus:'#bdba89',lateral_geniculate:'#ad9bc0',medial_geniculate:'#a798bb',
  cerebellum:'#b7b2a1',midbrain:'#b9a68e',pons:'#c7b59b',medulla:'#cabca8',superior_colliculus:'#b9a3a3',inferior_colliculus:'#baa998',corpus_callosum:'#d9cbb0',
  optic_tract:'#cab68a',optic_chiasm:'#c9b187',lateral_ventricle:'#87b5bd',third_ventricle:'#8dbcc4',fourth_ventricle:'#87acb5'
};
export const swatch = id=>colors[id] || '#b3b8a4';
export function directoryGroups(ids){
 const remaining=new Set(ids), found=groups.map(([name,keys])=>[name,keys.filter(id=>remaining.delete(id))]).filter(g=>g[1].length);
 if(remaining.size)found.push(['其他结构',Array.from(remaining)]);return found;
}
export const groupName = id=>groups.find(([,keys])=>keys.includes(id))?.[0]||'脑区';
export const sides={L:['左','Left'],R:['右','Right'],B:['双侧','Bilateral'],M:['中线 / 整体','Midline / whole']};
const icons={
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-9v.1"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',reset:'<path d="M4 11a8 8 0 1 1 1.7 6.2M4 5v6h6"/>',
 rotate:'<path d="M6 7C3 8 2 9.5 2 11.3c0 3 4.5 5.2 10 5.2s10-2.2 10-5.2c0-1.8-1.5-3.3-4-4.3M13 13l-3 3.6 3 3M9 5l3-2 3 2"/>',
 isolate:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zm0 9 8-4.5M12 12 4 7.5M12 12v9"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>',play:'<path d="m8 5 10.5 7L8 19z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',pause:'<path d="M8 5v14m8-14v14"/>',
 route:'<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M8 6h5a3 3 0 0 1 0 6h-2a3 3 0 0 0 0 6h5"/>'
};
export function icon(name){return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>';}
export function textSafe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

