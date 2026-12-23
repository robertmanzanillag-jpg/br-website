/* Where heavy media comes from. Replaced by the media workstream; this is the contract. */
window.BRM={
  clip:p=>`/videos/${p}.mp4`,
  poster:p=>'',
  photo:(k,w)=>k[0]==='d'?`https://drive.google.com/thumbnail?id=${encodeURIComponent(k.slice(2))}&sz=w${w}`:`https://previewengine-accl.zohoexternal.com/${w>1000?'image':'thumbnail'}/WD/${encodeURIComponent(k.slice(2))}?${w>1000?'width=1200&height=900':'size=l&version=1.0'}`,
  fallback:(k,w)=>''
};
