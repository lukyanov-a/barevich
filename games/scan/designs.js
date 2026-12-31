'use strict';

const styles = Club.beers.slice(0,20);
const tints = [50,0,204,238,140,302,266,190,20,110,325,225,75,167,270,314,35,90,184,125];
const prints = ['wrap.webp','peaks.webp',null];
// «Ралли» рисуем на холсте. Для остальных трёх позиций нужен один общий WebP.
function drawDesign(g,art,{style,design,vessel,topQR}) {
  const title = styles[style].toUpperCase();
  const w = g.canvas.width, mid = w/2;
  const hue = tints[style];
  g.save();
  if (design === 2) {
    // Диагональные гоночные полосы и клетчатая полоса по краям.
    g.fillStyle = 'hsl('+hue+',74%,42%)';
    g.fillRect(0,0,w,1120);
    g.save();
    g.transform(1,-.38,0,1,0,260);
    for (let i=-1;i<4;i++) {
      for (const [dy,h,color] of [[0,218,'#101722'],[226,18,'#fff2cd'],[260,39,'#ffb32a']]) {
        g.fillStyle = color;
        g.fillRect(0,dy+i*520,w,h);
      }
    }
    g.restore();
    for (let i=0;i<36;i++) for (let j=0;j<2;j++) {
      g.fillStyle = (i+j)%2 ? '#f9edd6' : '#100d18';
      for (const y of [114,931]) g.fillRect(i*39,y+j*39,39,39);
    }
    g.font = 'italic 900 106px Arial';
    g.lineWidth = 15;
    g.strokeStyle = '#14141a';
    g.textAlign = 'center';
    g.strokeText(title,mid,384,445);
    g.fillStyle = '#fff4d1';
    g.fillText(title,mid,384,445);
    g.font = 'italic 900 102px Arial';
    g.fillText('№ '+String(style+1).padStart(2,'0'),mid,860);
  } else {
    g.filter = 'hue-rotate('+hue+'deg)';
    g.drawImage(art,0,50,w,1050);
    g.filter = 'none';
    if (design === 1 || style !== 1) {
      const cy = design === 0 ? 274 : 390;
      g.beginPath();
      const h = design ? 162 : 229;
      g.roundRect(mid-237,cy-h/2,474,h,design === 0 ? 34 : 6);
      g.fillStyle = design === 0 ? '#141214' : '#081c30';
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = design === 0 ? '#ffc844' : '#ffedcf';
      g.stroke();
      g.fillStyle = '#fff0cc';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = design ? '900 87px Arial' : 'bold 84px Georgia';
      const lines = title.length > 10 ? title.split(' ') : [title];
      lines.forEach((s,i)=>g.fillText(s,mid,cy+6+(i-(lines.length-1)/2)*70,388));
    }
  }
  g.restore();
  g.textAlign = 'center';
  // Стык рисунка проходит под золотым кантом.
  for (const x of [0,w]) {
    g.fillStyle = '#082025';
    g.fillRect(x-9,50,18,1050);
    g.fillStyle = '#e9b955';
    g.fillRect(x-3,50,6,1050);
  }
  for (const x of [sideX,w-sideX]) {
    g.fillStyle = '#0a151be6';
    if (!topQR && x===sideX) {
      g.fillRect(x-178,425,356,280);
      g.fillStyle = '#ffedb9';
      g.font = 'bold 45px Georgia';
      g.fillText('БАРЕВИЧ',x,486);
      g.drawImage(qrLabel,x-qrLabel.width/2,codeY-qrLabel.height/2);
      continue;
    }
    g.fillRect(x-178,425,356,253);
    g.font = 'bold 51px Georgia';
    g.fillStyle = '#ffedb9';
    g.fillText('БАРЕВИЧ',x,503);
    g.fillStyle = '#ffc04b';
    g.fillRect(x-147,527,294,5);
    g.font = 'bold 38px Arial';
    g.fillText(title,x,587,298);
    g.fillText(vessel===1?'330 мл':'500 мл',x,640);
  }
}
