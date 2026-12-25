/* Chiến dịch v0.9 · Sông siêu hẹp ~14 m (eo 10 m, mở 16–17 m, cát nông 1,5 m), cắt giảm còn 1–2 trạm nghỉ/màn, dòng cua đẩy bờ ngẫu nhiên, 18 xoáy R16 & chuỗi Combo Domino (6 màn, 12 km, 60–90 phút). */
(function(){
'use strict';
const SPEC='Cơ chế tab 5 v0.5; bố cục v0.9 sông siêu hẹp ~14 m (eo 10 m), chặng dài 1–2 trạm nghỉ, dòng cua đẩy bờ ngẫu nhiên & chuỗi Combo Domino theo chỉ đạo chủ dự án';
const DEFAULT_SEED=20261223;
// Các dòng nước thường dùng hệ số v0.10. Xoáy dùng bảng theo chặng từ src/game/encounters.mjs.
const FLOW_SCALE=1.4, flowOf=v=>+(v*FLOW_SCALE).toFixed(2);
const FLOW={base:flowOf(.5),rapid:flowOf(-3.6),boost:flowOf(3),reverse:flowOf(-1.2),cross:flowOf(1.2),pipe:flowOf(1.5),gate:flowOf(1)};
const STAGES=[[],[[1,1.35,0,null,null],[2,2.2,0.42,11,null]],[[2,2.45,0.5,10,null],[2,2.7,0.58,9,null]],[[2,2.95,0.66,8,null],[3,3.1,0.72,8,1],[3,3.3,0.78,7.5,0.95]],[[3,3.5,0.84,7.25,0.9],[3,3.65,0.9,7,0.85],[3,3.8,0.96,6.75,0.8]],[[3,3.95,1.02,6.5,0.7],[3,4.1,1.08,6,0.6],[4,4.15,1.1,5.75,0]],[[4,4.2,1.12,5.5,0],[4,4.35,1.18,5,0],[4,4.5,1.24,4.5,0]]];
const TIERS=["","Chill","Vừa","Lớn","Tử thần"];
const viNum=(n,d=1)=>Number(n).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/-/g,'−');

const mechanics={
  rest:{name:'Trạm nghỉ',source:'5.2 · B-13, B-147 · v0.9',summary:'Trạm dài 30 m, cờ xanh và phao vàng. v0.9 cắt giảm còn 1–2 trạm/màn (10 trạm toàn chiến dịch) tạo các chặng liền mạch 593–805 m để mỗi lần về trạm đều mang cảm giác chinh phục thật sự. Dừng ≤1 m/s đủ 2 s để sửa thuyền, nhận chèo, hạ Giận 25; vùng 40 m trước trạm sạch mối nguy.'},
  gate:{name:'Cửa gắt và nhánh vòng',source:'5.6 · B-170, B-186, QĐ-73',summary:'Hai hàng đá cách 12 m trên đoạn mở 16–17 m; khe 3 m lệch ngang 6 m, hành lang vào 4×10 m, dòng ngang 1 m/s chống hướng lách. Nhánh vòng C¹ R12 rộng ≥6 m đi qua không mối nguy (dài hơn ~13–15 m) nhưng mất sao 2.'},
  softGate:{name:'Cặp phao mềm',source:'5.8 · B-177',summary:'Hai hàng phao cách nhau 12 m. Cổng thường rộng 4 m, lệch ngang 5 m. Màn 1 có một cặp khởi động và hai cặp tính sao, rộng 6 m, lệch ngang 3 m. Chạm phao không làm hỏng xuồng.'},
  rapid:{name:'Ghềnh ngược eo siêu hẹp',source:'5.6 · B-171, QĐ-56 · v0.9',summary:'16 m (8/2/6, dòng lõi '+viNum(FLOW.rapid)+' m/s) đặt trong eo thắt cổ chai ~10 m (nước sâu chỉ còn 7–7,5 m giữa hai mép cát nông 1,5 m) và thường nối domino ngay sau đó với gỗ trôi, đàn vịt hoặc ống xả ↔ bãi cạn. Lệch mũi khi ép ga ≥90% sẽ trồi ngay lên bờ cát (F5/C2).'},
  boost:{name:'Luồng xuôi eo 10,5 m',source:'5.5 · D-11, B-155 · v0.9',summary:'Dải nước 30 m cộng '+viNum(FLOW.boost).replace(/^/,"+")+' m/s siết qua eo 10,5 m rồi đổ vào đoạn mở 16,5 m có đàn vịt (cách 55 m, lối tránh ≥9 m) và nối tiếp chuỗi đá ngầm domino buộc hãm tốc và bẻ mũi liên hoàn.'},
  ducks:{name:'Đàn vịt',source:'5.3 · D-12, D-25 · v0.9',summary:'Sáu con bơi 0,3 m/s theo cụm gọn 3,4 m lệch về phía mép cạn, mở lối an toàn ≥6 m (≥9 m sau luồng xuôi) phía đối diện. Chọn nhầm bên sát cát hoặc tông chết 3 con (F4) đều trả giá đắt trên chặng dài.'},
  buffalo:{name:'Trâu ngầm',source:'5.3 · D-12 · v0.9',summary:'Chu kỳ 7 s: trồi 4 s, lặn 3 s, bong bóng báo trước 1,5 s. Thường xuất hiện trong chuỗi domino sau ngược dòng hoặc nối đá ngầm trên lòng sông hẹp 13,5–15 m.'},
  pipe:{name:'Ống xả',source:'5.3 · D-09, D-14 · v0.9',summary:'Dòng ngang '+viNum(FLOW.pipe).replace(/^/,"+")+" m/s"+' bán kính 6 m, vùng bẩn r4 m (+25/+40 Giận sau 0,5 s). Trên sông hẹp 13,5–15 m, dòng đẩy ép thẳng xuồng sang bãi cạn đối diện trong hành lang sạch đúng 6,0 m.'},
  rock:{name:'Cụm đá ngầm',source:'5.3 · D-10, D-23 · v0.9',summary:'Cụm 2–3 hòn bán kính 0,80–1,15 m xếp chữ chi trên sông hẹp 13,5–15 m (bọt báo 45 m); thường đóng vai mắt xích domino sau xoáy, vịt, trâu hoặc ống xả. Lách quá tay dễ trồi mép cát nông 1,5 m.'},
  shoal:{name:'Bãi cạn & bờ cát mắc cạn',source:'5.3 · D-22, D-26 · v0.9',summary:'Cả hai bờ luôn có dải cát nông 1,5 m (F5 nếu kẹt đáy; C2 nếu chân vịt cày cát >30% ga). Bãi cạn lấn 4,5–5,0 m kèm dòng xiên mạnh '+viNum(FLOW.cross).replace(/^/,"+")+" m/s"+' khiến nước sâu chỉ còn 7,5–8,5 m.'},
  vortex:{name:'Xoáy nước R16',source:'Bố cục v0.9 · src/game/encounters.mjs',summary:'18 xoáy trong 16 chặng. Cấp xoáy và lực nước tăng theo chặng. Đổi seed giữ nguyên cấp và có thể đổi chướng ngại khi ra khỏi xoáy. Vũng rộng 17 m, lối ngoài rộng 6 m.'},
  log:{name:'Gỗ trôi ngang',source:'5.3 · Tab 5 · v0.9',summary:'Khúc gỗ 5,5 m trôi ngang chu kỳ 12 s trên sông hẹp 13,5–15 m (lối thoáng đối diện ≥6,2 m), thường đặt làm mắt xích domino ngay sau ghềnh ngược, bãi cạn hoặc xoáy nước.'},
  narrow:{name:'Eo siêu hẹp 10 m / Đoạn mở 16–17 m',source:'5.3 · Tab 5 · v0.9',summary:'Lòng sông nền trung bình ~14 m (15→13,5 m). Tại ghềnh ngược, ngược dòng và luồng xuôi, sông thắt cổ chai còn 10–10,5 m (nước sâu chỉ 7–7,5 m) cực kỳ dễ trồi bờ cát; tại cửa gắt, xoáy R16 và đàn vịt sau tăng tốc, sông mở mượt 16–17 m.'},
  current:{name:'Dòng chảy mạnh & Dòng cua đẩy bờ',source:'5.3 · D-09 · v0.9',summary:'Gồm dòng ngược '+viNum(FLOW.reverse)+' m/s trong eo 10 m, dòng xiên '+viNum(FLOW.cross).replace(/^/,"+")+" m/s"+' vào bãi cạn và DÒNG CUA ĐẨY BỜ ('+"+"+viNum(flowOf(1.15))+"–"+viNum(flowOf(1.45))+' m/s) xuất hiện ngẫu nhiên ở ~45% khúc cua: nếu không chèo ngược lực đẩy vào bờ ngoài sẽ lập tức trồi lên bờ cát mắc cạn.'},
  wind:{name:'Gió xiên',source:'5.3 · D-09 · v0.9',summary:'Gió ngang 75–135 N (tăng/giảm 3 s) phủ lên cụm thử thách trên lòng sông 13,5–15 m (tránh eo 10 m và xoáy R16); không bù chèo kịp sẽ bị thổi dạt vào dải cát nông 1,5 m.'},
  rain:{name:'Mưa giảm tầm nhìn',source:'5.3 · D-09, B-149',summary:'Mưa kéo dài phủ lên cụm thử thách, làm mờ nền còn 60% (cảnh báo trước 5 s) nhưng dấu báo mối nguy vẫn rõ từ 45/55 m. Không chồng lên trâu, xoáy hay trạm.'},
  waves:{name:'Sóng mặt nước',source:'5.3 · D-09, QĐ-36',summary:'Sóng cao 0,15 m giúp đọc hướng gió và dòng chảy; chỉ có hình và tiếng, không gây Độ sốc.'},
  hyacinth:{name:'Lục bình trôi',source:'5.4 · D-19, QĐ-9',summary:'Cụm lục bình vô hại trôi ở khoảng trống giữa các chuỗi domino giúp đọc chiều dòng chảy; chạm không đổi tốc, Giận hay Nhiệt.'},
  net:{name:'Lưới cá phao trắng',source:'5.4 · D-21, QĐ-9',summary:'Hàng phao trắng vô hại viền hành lang nước sạch rộng 6 m giữa lòng sông hẹp; không vướng chân vịt.'},
  raft:{name:'Bè chuối',source:'5.4 · D-20, QĐ-9',summary:'Bè chuối vô hại trôi chậm sát mép nước nông dùng làm mốc căn tỉ lệ thân xuồng 5,5 m trên sông hẹp.'},
  harmless:{name:'Vật vô hại',source:'5.4 · D-19–21, QĐ-9',summary:'Lục bình chỉ dòng, bè chuối chỉ tỉ lệ, lưới cá chỉ lối. Chạm không đổi tốc độ, Giận, Nhiệt hay Độ sốc.'}
};

const feature=(level,type,s,end,opts={})=>({
  id:`M${level}-${type.toUpperCase()}-${Math.round(s)}${opts.key?'-'+opts.key:''}`,
  type,
  name:opts.name||`${mechanics[type]?.name||type} · ${Math.round(s)}${end!=null?`–${Math.round(end)}`:''} m`,
  s,...(end==null?{}:{end}),
  ...(opts.y==null?{}:{y:opts.y}),
  ...(opts.side?{side:opts.side}:{}),
  ...(opts.radius==null?{}:{radius:opts.radius}),
  ...(opts.width==null?{}:{width:opts.width}),
  ...(opts.phase==null?{}:{phase:opts.phase}),
  ...(opts.mirror?{mirror:opts.mirror}:{}),
  description:opts.description||mechanics[type]?.summary||'',
  source:opts.source||SPEC,
  params:opts.params||{}
});

const SPINES=[{"id":1,"length":1500,"name":"Hạ lưu cửa sông","subtitle":"Chặng đầu 17 m có phao tính làn và tốc độ · trạm nghỉ ở 735 m · chặng sau 15 m (eo 10,5 m · mở 17 m) · 2 xoáy R16","gates":[{"s":194,"segIndex":0},{"s":528,"segIndex":0},{"s":941,"segIndex":1}],"vortices":[{"s":361,"dir":"right","segIndex":0,"hasSharpFollow":true,"followBendStart":373.5,"followBendEnd":411.5,"followDir":"left","followRadius":24},{"s":1202,"dir":"left","segIndex":1,"hasSharpFollow":false,"followBendStart":1214.5,"followBendEnd":1262.5,"followDir":"right","followRadius":70}],"tuples":[[0,53,-25.5],[53,117,53.15],[117,172,-63.83],[234,348.5,65.74],[348.5,373.5,16],[373.5,411.5,-24],[411.5,506,-65.94],[568,630,66.29],[630,731,-62.78],[731,793,37.8],[793,865,-31.05],[865,919,67.52],[981,1041,-61.99],[1041,1148,48.76],[1148,1189.5,-42.84],[1189.5,1214.5,-16],[1214.5,1262.5,70],[1262.5,1378.5,53.15],[1378.5,1458.5,-33.52],[1458.5,1500,40.65]]},{"id":2,"length":1700,"name":"Khúc quanh cù lao","subtitle":"Sông siêu hẹp 14,5 m (eo 10,5 m · mở 17 m · cát nông 1,5 m) · 1 trạm nghỉ · 2 chặng dài 805 m · 2 xoáy R16 & combo domino","gates":[{"s":205,"segIndex":0},{"s":607,"segIndex":0},{"s":1023,"segIndex":1},{"s":1437,"segIndex":1}],"vortices":[{"s":406,"dir":"left","segIndex":0,"hasSharpFollow":true,"followBendStart":418.5,"followBendEnd":456.5,"followDir":"right","followRadius":25},{"s":1230,"dir":"right","segIndex":1,"hasSharpFollow":false,"followBendStart":1242.5,"followBendEnd":1290.5,"followDir":"left","followRadius":75}],"tuples":[[0,86,37.72],[86,183,-65.1],[245,313,52.59],[313,393.5,-57.64],[393.5,418.5,-16],[418.5,456.5,25],[456.5,497.5,23.1],[497.5,585,-67.42],[647,724,58.57],[724,813,-51.59],[813,905,45.07],[905,1001,-60.75],[1063,1133,56.5],[1133,1217.5,-55.05],[1217.5,1242.5,16],[1242.5,1290.5,-75],[1290.5,1330.5,24.1],[1330.5,1415,-56.65],[1477,1535,52.74],[1535,1605,-58.36],[1605,1700,38.27]]},{"id":3,"length":1900,"name":"Vàm nước xiết","subtitle":"Sông siêu hẹp 14 m (eo 10 m · mở 16,5 m · cát nông 1,5 m) · 2 trạm nghỉ · 3 chặng dài 593 m · 3 xoáy R16 & combo domino","gates":[{"s":181,"segIndex":0},{"s":441,"segIndex":0},{"s":811,"segIndex":1},{"s":1410,"segIndex":2},{"s":1683,"segIndex":2}],"vortices":[{"s":311,"dir":"right","segIndex":0,"hasSharpFollow":true,"followBendStart":323.5,"followBendEnd":361.5,"followDir":"left","followRadius":26},{"s":1016,"dir":"left","segIndex":1,"hasSharpFollow":false,"followBendStart":1028.5,"followBendEnd":1076.5,"followDir":"right","followRadius":56},{"s":1547,"dir":"right","segIndex":2,"hasSharpFollow":true,"followBendStart":1559.5,"followBendEnd":1597.5,"followDir":"left","followRadius":24}],"tuples":[[0,39,-26.7],[39,117,66.13],[117,159,-63.23],[221,298.5,51.3],[298.5,323.5,16],[323.5,361.5,-26],[361.5,419,-54.12],[481,584,66.56],[584,680,-66.1],[680,789,67.74],[851,922,-54.04],[922,1003.5,61.3],[1003.5,1028.5,-16],[1028.5,1076.5,56],[1076.5,1173.5,-44.56],[1173.5,1285.5,62.49],[1285.5,1388,-63.71],[1450,1534.5,52.47],[1534.5,1559.5,16],[1559.5,1597.5,-24],[1597.5,1638.5,-27.1],[1638.5,1661,33.4],[1723,1816,-55.86],[1816,1900,54.62]]},{"id":4,"length":2100,"name":"Rạch bãi bồi","subtitle":"Sông siêu hẹp 14 m (eo 10 m · mở 16,5 m · cát nông 1,5 m) · 2 trạm nghỉ · 3 chặng dài 660 m · 3 xoáy R16 & combo domino","gates":[{"s":188,"segIndex":0},{"s":493,"segIndex":0},{"s":861,"segIndex":1},{"s":1179,"segIndex":1},{"s":1578,"segIndex":2}],"vortices":[{"s":341,"dir":"left","segIndex":0,"hasSharpFollow":true,"followBendStart":353.5,"followBendEnd":391.5,"followDir":"right","followRadius":23},{"s":1020,"dir":"right","segIndex":1,"hasSharpFollow":false,"followBendStart":1032.5,"followBendEnd":1080.5,"followDir":"left","followRadius":61},{"s":1817,"dir":"left","segIndex":2,"hasSharpFollow":true,"followBendStart":1829.5,"followBendEnd":1867.5,"followDir":"right","followRadius":25}],"tuples":[[0,41,-23.8],[41,124,58.88],[124,166,-55.56],[228,328.5,46.74],[328.5,353.5,-16],[353.5,391.5,23],[391.5,441.5,-23.7],[441.5,471,55.88],[533,627,-54.54],[627,676,60.67],[676,750,-65.18],[750,839,49.68],[901,1007.5,-44.72],[1007.5,1032.5,16],[1032.5,1080.5,-61],[1080.5,1118.5,24.7],[1118.5,1157,-43.48],[1219,1274,60.49],[1274,1365,-62.52],[1365,1455,46.96],[1455,1556,-62.59],[1618,1715,50.49],[1715,1804.5,-55.37],[1804.5,1829.5,-16],[1829.5,1867.5,25],[1867.5,1906.5,23.8],[1906.5,2008.5,-65.73],[2008.5,2100,47.14]]},{"id":5,"length":2300,"name":"Ngã ba gió chướng","subtitle":"Sông siêu hẹp 13,5 m (eo 10 m · mở 16 m · cát nông 1,5 m) · 2 trạm nghỉ · 3 chặng dài 727 m · 4 xoáy R16 & combo domino","gates":[{"s":196,"segIndex":0},{"s":545,"segIndex":0},{"s":935,"segIndex":1},{"s":1692,"segIndex":2},{"s":2054,"segIndex":2}],"vortices":[{"s":371,"dir":"right","segIndex":0,"hasSharpFollow":true,"followBendStart":383.5,"followBendEnd":421.5,"followDir":"left","followRadius":24},{"s":1117,"dir":"left","segIndex":1,"hasSharpFollow":false,"followBendStart":1129.5,"followBendEnd":1177.5,"followDir":"right","followRadius":66},{"s":1298,"dir":"right","segIndex":1,"hasSharpFollow":true,"followBendStart":1310.5,"followBendEnd":1348.5,"followDir":"left","followRadius":26},{"s":1873,"dir":"left","segIndex":2,"hasSharpFollow":false,"followBendStart":1885.5,"followBendEnd":1933.5,"followDir":"right","followRadius":60}],"tuples":[[0,52,23.3],[52,121,-57.22],[121,174,46.94],[236,316,-44.41],[316,358.5,39.81],[358.5,383.5,16],[383.5,421.5,-24],[421.5,463.5,-24.6],[463.5,523,46.84],[585,654,-47.19],[654,728,66.93],[728,814,-39.4],[814,913,43.25],[975,1056,-44.93],[1056,1104.5,33.63],[1104.5,1129.5,-16],[1129.5,1177.5,66],[1177.5,1221.5,-26.6],[1221.5,1285.5,64.29],[1285.5,1310.5,16],[1310.5,1348.5,-26],[1348.5,1386.5,-24.2],[1386.5,1492.5,66.13],[1492.5,1568.5,-33.26],[1568.5,1670,61.93],[1732,1819,-61.27],[1819,1860.5,44.62],[1860.5,1885.5,-16],[1885.5,1933.5,60],[1933.5,1971.5,-23.9],[1971.5,2032,66.35],[2094,2195,-66.13],[2195,2300,49.99]]},{"id":6,"length":2500,"name":"Thượng nguồn xoáy sâu","subtitle":"Sông siêu hẹp 13,5 m (eo 10 m · mở 16 m · cát nông 1,5 m) · 2 trạm nghỉ · 3 chặng dài 793 m · 4 xoáy R16 & thử thách domino tối đa","gates":[{"s":204,"segIndex":0},{"s":598,"segIndex":0},{"s":992,"segIndex":1},{"s":1297,"segIndex":1},{"s":1869,"segIndex":2}],"vortices":[{"s":401,"dir":"left","segIndex":0,"hasSharpFollow":true,"followBendStart":413.5,"followBendEnd":451.5,"followDir":"right","followRadius":25},{"s":1145,"dir":"right","segIndex":1,"hasSharpFollow":false,"followBendStart":1157.5,"followBendEnd":1205.5,"followDir":"left","followRadius":71},{"s":1450,"dir":"left","segIndex":1,"hasSharpFollow":true,"followBendStart":1462.5,"followBendEnd":1500.5,"followDir":"right","followRadius":23},{"s":2174,"dir":"right","segIndex":2,"hasSharpFollow":false,"followBendStart":2186.5,"followBendEnd":2234.5,"followDir":"left","followRadius":65}],"tuples":[[0,46,23.6],[46,140,-43.81],[140,182,58.91],[244,281,-26.7],[281,388.5,52.44],[388.5,413.5,-16],[413.5,451.5,25],[451.5,490.5,-24.7],[490.5,576,64.06],[638,708,-48.29],[708,816,41.51],[816,925,-51.41],[925,970,42.33],[1032,1068,-27.5],[1068,1132.5,55.69],[1132.5,1157.5,16],[1157.5,1205.5,-71],[1205.5,1250.5,-23],[1250.5,1275,32.04],[1337,1437.5,-52.36],[1437.5,1462.5,-16],[1462.5,1500.5,23],[1500.5,1537.5,26.9],[1537.5,1600.5,-32.43],[1600.5,1675.5,55.69],[1675.5,1724.5,-43.47],[1724.5,1805.5,46.47],[1805.5,1847,-64.92],[1909,1970,66.86],[1970,2029,-55.08],[2029,2120,59.27],[2120,2161.5,-58.07],[2161.5,2186.5,16],[2186.5,2234.5,-65],[2234.5,2279.5,26],[2279.5,2386.5,-51.17],[2386.5,2500,63.25]]}];

function mulberry32(a){
  let t=a>>>0;
  return function(){
    t=(t+0x6D2B79F5)>>>0;
    let r=Math.imul(t^(t>>>15),1|t);
    r^=r+Math.imul(r^(r>>>7),61|r);
    return ((r^(r>>>14))>>>0)/4294967296;
  };
}
function shuffle(arr,rng){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function overlaps(a,b,c,d){return Math.max(a,c)<Math.min(b,d);}

// v0.9 Reduced checkpoints: 1 rest (2 marathon reaches ~705-805m) on M1-M2; 2 rests (3 marathon reaches ~593-793m) on M3-M6!
function sectionsFor(level,length){
  const n=level<=2?2:3,playable=length-60-30*(n-1),base=Math.floor(playable/n),extra=playable%n;
  const sections=[{kind:'start',start:0,end:30,points:0,name:'Bến đi · nước lặng'}];
  let s=30;
  for(let i=0;i<n;i++){
    const e=s+base+(i<extra?1:0);
    sections.push({kind:'segment',start:s,end:e,points:null,name:`Chặng dài ${i+1} · domino ngẫu nhiên`});
    s=e;
    if(i<n-1){sections.push({kind:'rest',start:s,end:s+30,points:0,name:`Trạm nghỉ ${i+1}`});s+=30;}
  }
  sections.push({kind:'finish',start:s,end:length,points:0,name:'Bến đến · dừng 2 giây'});
  return sections;
}

const ENC_NAMES={
  gate:'Cửa gắt & nhánh vòng (16–17 m)',
  vortexBend:'Combo Domino · Xoáy R16 → Cua gắt đẩy bờ',
  vortexRock:'Combo Domino · Xoáy R16 → Cua gắt → Đá ngầm',
  vortexLog:'Combo Domino · Xoáy R16 → Gỗ trôi ngang',
  vortexRocks:'Combo Domino · Xoáy R16 → Cụm đá chữ chi',
  vortexPipeShoal:'Combo Domino · Xoáy R16 → Ống xả ↔ Bãi cạn',
  vortexDucks:'Combo Domino · Xoáy R16 → Đàn vịt',
  boostSlalom:'Combo Domino · Eo luồng xuôi 10,5 m → Vịt → Đá chữ chi',
  rapidLog:'Combo Domino · Eo ghềnh 10 m → Gỗ trôi ngang',
  rapidPipeShoal:'Combo Domino · Eo ghềnh 10 m → Ống xả ↔ Bãi cạn',
  rapidDuck:'Combo Domino · Eo ghềnh 10 m → Đàn vịt',
  reverseBuffaloRock:'Combo Domino · Eo ngược dòng 10 m → Trâu → Đá chữ chi',
  shoalLogDomino:'Combo Domino · Bãi cạn dòng xiên → Gỗ trôi ngang',
  pipeRockDomino:'Combo Domino · Ống xả ↔ Bãi cạn → Cụm đá chữ chi',
  rocks:'Cụm đá chữ chi',
  rapid:'Eo ghềnh ngược 10 m',
  buffalo:'Trâu ngầm sát mép cạn',
  pipeShoal:'Ống xả ↔ Bãi cạn (lối 6 m)',
  log:'Gỗ trôi ngang',
  shoal:'Bãi cạn & dòng xiên '+viNum(FLOW.cross).replace(/^/,"+")+" m/s"+'',
  soft4:'Cặp phao mềm lệch',
  reverse:'Eo ngược dòng 10 m',
  bendPush:'Dòng đẩy bờ cua ngẫu nhiên',
  rain:'Mưa giảm tầm nhìn',
  wind:'Gió xiên đổi hướng',
  waves:'Sóng mặt nước'
};

// Exact longitudinal footprints for 0% seed overshoot across all domino combos and standalone encounters!
const NEED={
  boostSlalom:100,reverseBuffaloRock:96,rapidDuck:74,rapidPipeShoal:68,pipeRockDomino:68,
  shoalLogDomino:50,rapidLog:44,rocks:38,reverse:34,pipeShoal:30,shoal:28,rapid:16,soft4:14,buffalo:4,log:4
};

// v0.9 Ultra-narrow river: average ~14 m (15->13.5 m), pinch chutes ~10 m (10.5->10 m), open pockets 16-17 m, continuous 1.5 m shallow grounding shelf!
const LEVEL_WIDTH=[15.0,14.5,14.0,14.0,13.5,13.5];
const PINCH_WIDTH=[10.5,10.5,10.0,10.0,10.0,10.0];
const OPEN_WIDTH=[17.0,17.0,16.5,16.5,16.0,16.0];
const SHALLOW_EDGE=1.5;

// Chặng đầu màn 1 cho người mới thêm khoảng sửa hướng. Áp dụng sau khi xếp
// chướng ngại theo Seed để giữ vị trí của chúng và thứ tự sinh chặng sau.
function easeFirstReach(features,encounters,bends,rest){
  const featureById=new Map(features.map(f=>[f.id,f]));
  const introWidth=17, taper=20, minRadius=90;
  // Lấy cùng chiều với cặp tính sao đầu, không rút thêm số ngẫu nhiên.
  const side=features.find(f=>f.type==='gate'&&f.s===194).mirror==='left-right'?1:-1;
  const opening=[42,54].map((s,i)=>feature(1,'softGate',s,null,{
    key:i?'B':'A',width:6,y:side*(i?-1:1)*1.5,
    name:'Phao khởi động '+(i?'B':'A')+' · '+s+' m',
    description:'Thử đổi làn và đổi ga trước khi vào chặng. Trượt nhịp mất đà, không tăng Giận hay trừ sao.',
    params:{harmless:true,role:'warmup'}
  }));
  features.push(...opening);
  encounters.push({id:'M1-WARMUP',theme:'soft4',name:'Phao khởi động',start:42,end:54,
    purpose:'Đổi làn và lấy đà qua hai hàng phao trước mối nguy đầu.',featureIds:opening.map(m=>m.id)});
  features.push(feature(1,'narrow',0,rest.start-taper,{
    width:introWidth,name:'Lòng sông chặng đầu · 17 m',
    description:'Lòng sông rộng 17 m ngoài các eo và vũng xoáy, thu về 15 m khi đến trạm nghỉ.',
    params:{width:introWidth,taper,role:'introPocket'}
  }));

  for(let i=0;i<bends.length;i++){
    const b=bends[i];
    if(b.start>=rest.end||b.radius===16||b.radius>=minRadius)continue;
    if(b.end>rest.end)bends.splice(i+1,0,{...b,start:rest.end});
    bends[i]={...b,end:Math.min(b.end,rest.end),radius:minRadius,source:'Cân bằng chặng đầu màn 1 · cua thoải R90'};
  }

  // Tăng độ khó dần trong 100 m đầu sau trạm trước khi thử cửa đá.
  const exit=rest.end+100;
  for(const b of bends)if(b.start>=rest.end&&b.start<exit&&b.radius<50){
    b.radius=50;
    b.source='Cân bằng màn 1 · đoạn chuyển sau trạm R50';
  }
  for(const f of features)if(f.s>=rest.end&&f.s<exit+50&&f.type==='current'&&f.params.lateral){
      f.params.lateral=+(f.params.lateral*(f.s < exit ? .5 : .75)).toFixed(2);
    f.name='Dòng ngang sau trạm · '+f.s+'–'+f.end+' m';
    f.description='Dòng ngang tối đa '+viNum(Math.abs(f.params.lateral),2)+' m/s sau trạm. Chèo bù về phía nước sâu.';
  }

  for(const f of features){
    if(f.s>=rest.start)continue;
    if(f.params.role==='pinchChute'){
      const span=f.width+introWidth-15;
      f.params.deepWidth=span-2*SHALLOW_EDGE;
      f.name='Eo tập · '+viNum(span,1)+' m · '+f.s+'–'+f.end+' m';
      f.description='Lòng sông thu từ 17 m còn '+viNum(span,1)+' m. Phần nước sâu rộng '+viNum(f.params.deepWidth,1)+' m.';
    }
    if(f.params.role==='bendPush')f.name='Dòng đẩy ngang nhẹ · '+f.s+'–'+f.end+' m';
  }
  for(const e of encounters){
    if(e.start>=rest.start)continue;
    if(e.theme==='gate'){
      const [gateId,pocketId]=e.featureIds,g=featureById.get(gateId);
      const index=features.indexOf(g),sign=g.mirror==='left-right'?1:-1;
      const markers=[g.s,g.end].map((s,i)=>feature(1,'softGate',s,null,{
        key:i?'B':'A',width:6,y:sign*(i?-1:1)*1.5,
        name:`Phao đổi nhịp ${i+1}/2 · ${s} m`,
        description:'P1 đưa xuồng vào đúng làn, P2 giữ tốc độ trong dải '+(i?'nhanh':'chậm')+'. Chạm phao không làm hỏng xuồng.',
        params:{harmless:true,warningDistance:45,role:'introMarkers'}
      }));
      const pocket=featureById.get(pocketId);
      if(g.type!=='gate'||pocket?.params.role!=='openPocket')throw Error('Cửa tập thiếu đoạn mở');
      features.splice(index,1,...markers);
      features.splice(features.indexOf(pocket),1);
      Object.assign(e,{theme:'soft4',name:'Phao đổi nhịp',purpose:'Qua hai hàng phao đúng làn và đúng tốc độ. Hàng đầu chậm, hàng sau nhanh.',featureIds:markers.map(m=>m.id)});
    }
    const currents=e.featureIds.map(key=>featureById.get(key)).filter(f=>f?.type==='current'&&f.params.lateral);
    for(const f of currents){
      f.params.lateral=+(f.params.lateral*.25).toFixed(2);
      f.description=`Dòng ngang chặng đầu đạt tối đa ${viNum(Math.abs(f.params.lateral),2)} m/s. Đọc mũi tên dòng và chèo bù trước khi tới bờ cát.`;
    }
    if(currents.length){
      e.purpose='Đọc dòng ngang nhẹ, giảm tốc và chèo bù để giữ xuồng trong luồng.';
      if(e.name.includes('dòng xiên'))e.name='Bãi cạn và dòng xiên nhẹ';
    }
    if(e.featureIds.some(k=>featureById.get(k)?.params.role==='pinchChute'))e.name=e.name.replace(/10([,.]5)? m/,'12,5 m');
    if(e.theme==='vortexRock'||e.theme==='vortexBend'){
      const rock=e.theme==='vortexRock';
      e.name=rock?'Xoáy R16 và đá ngầm sau cua':'Xoáy R16 và dòng đẩy ngang sau cua';
      e.purpose='Chọn lối ngoài hoặc tận dụng đà xoáy rồi hạ ga để '+(rock?'tránh đá ngầm.':'chèo bù dòng ngang.');
    }
  }
}

function createLevel(spine,seed){
  const id=spine.id,length=spine.length,width=LEVEL_WIDTH[id-1],pinchWidth=PINCH_WIDTH[id-1],openWidth=OPEN_WIDTH[id-1],half=width/2;
  const rng=mulberry32((seed*2654435761+id*104729)>>>0);
  const sections=sectionsFor(id,length),segments=sections.filter(q=>q.kind==='segment');
  const bends=spine.tuples.map(([start,end,r])=>({start,end,radius:Math.abs(r),direction:r<0?'left':'right',source:Math.abs(r)===16?'Tab 5 · đỉnh cua xoáy R16':Math.abs(r)<=28?'Bố cục v0.9 · cua gắt R22–28':'Bố cục v0.9 · vòng cua chữ S/U'}));
  const features=[],encounters=[];
  const push=f=>(features.push(f),f.id);
  let gateCount=0,buffaloCount=0,rockClusterCount=0;
  const duckPositions=[],buffaloPositions=[];

  const segFixed=segments.map(()=>[]);
  const segThemesList=segments.map(()=>new Set());
  const segCounts=segments.map(()=>0);

  // Helper builders for consistent narrow-river hazard geometry across both standalone & domino chains
  function addRockPair(sStart,count,step,fs,tagPrefix){
    const baseSign=(rockClusterCount++ +(rng()<0.5?0:1))%2?1:-1;
    for(let k=0;k<count;k++){
      const rs=sStart+k*step;
      const ry=+((k%2===0?baseSign:-baseSign)*(half*0.34+(k===1?0.35:0.1))).toFixed(2);
      const rad=+(0.80+((k+id)%3)*0.15).toFixed(2);
      const escW=+(half+Math.abs(ry)-rad).toFixed(1);
      fs.push(push(feature(id,'rock',rs,null,{key:`${tagPrefix}R${k+1}`,y:ry,radius:rad,name:`Đá ngầm ${k+1}/${count} · ${rs} m`,description:`Cụm ${count} hòn đá chữ chi trên sông hẹp ${viNum(width,1)} m (r = ${viNum(rad,2)} m tại y = ${viNum(ry,1)} m), vòng bọt báo 45 m; lối thoáng ${viNum(escW,1)} m (lách quá tay chạm mép cát 1,5 m).`,params:{warningDistance:45,escapeWidth:escW,clusterSize:count}})));
    }
    return sStart+(count-1)*step+2;
  }
  function addLog(sAt,fs,keySuffix){
    const sgn=rng()<0.5?1:-1,sweepHalf=width>=14.0?1.0:0.8;
    const baseY=+(sgn*(half-2.75-sweepHalf-0.2)).toFixed(2);
    const escW=+(half-(2.75+sweepHalf-Math.abs(baseY))).toFixed(1);
    fs.push(push(feature(id,'log',sAt,null,{key:keySuffix||'',y:baseY,description:`Khúc gỗ 5,5 m trôi ngang chu kỳ 12 s (quét ±${viNum(sweepHalf,1)} m quanh y = ${viNum(baseY,1)} m trên sông hẹp ${viNum(width,1)} m), có vết nước & cờ đỏ; lối thoáng đối diện ${viNum(escW,1)} m.`,params:{period:12,speed:.8,sweepHalf,escapeWidth:escW,warningDistance:45}})));
    return sAt+4;
  }
  function addPipeShoal(sAt,len,fs,keySuffix){
    const side=rng()<0.5?'right':'left',opp=side==='right'?'left':'right',setback=0.4;
    const depth=+(Math.max(3.1,Math.min(4.6,width-setback-4-6.0))).toFixed(1);
    const cleanW=+(width-setback-4-depth).toFixed(1);
    fs.push(push(feature(id,'pipe',sAt+10,null,{key:keySuffix||'',side,description:`Ống xả bờ ${side==='left'?'trái':'phải'} trên sông hẹp ${viNum(width,1)} m: bẩn r4 m (+25/+40 Giận) và dòng đẩy ${viNum(FLOW.pipe).replace(/^/,"+")+" m/s"} ép thẳng sang bãi cạn đối diện; hành lang sạch đúng ${viNum(cleanW,1)} m.`,params:{crossCurrent:FLOW.pipe,currentRadius:6,dirtyRadius:4,dirtyDwell:.5,cleanWidth:cleanW,warningDistance:45,shoreSetback:setback}})));
    fs.push(push(feature(id,'shoal',sAt,sAt+len,{key:keySuffix||'',side:opp,description:`Bãi cạn đối diện ống xả lấn ${viNum(depth,1)} m từ bờ ${opp==='left'?'trái':'phải'}; không bù lực đẩy ${viNum(FLOW.pipe).replace(/^/,"+")+" m/s"} kịp sẽ trồi ngay lên cát mắc cạn (F5).`,params:{intrusion:depth,warningDistance:45,escapeWidth:cleanW}})));
    return sAt+len;
  }
  function addDucks(sAt,fs,isPostBoost,localWidth){
    const wUse=localWidth||width,hUse=wUse/2,sgn=rng()<0.5?1:-1,flockW=3.4;
    const minLane=isPostBoost?9.0:6.8;
    const reqY=Math.ceil((minLane+flockW/2-hUse)*10)/10;
    const dy=+(sgn*Math.max(2.1,Math.min(hUse-flockW/2-1.85,reqY))).toFixed(1);
    const openLane=Math.floor((hUse+Math.abs(dy)-flockW/2)*100)/100;
    fs.push(push(feature(id,'ducks',sAt,sAt+12,{y:dy,description:`Đàn sáu vịt (bề ngang ${viNum(flockW,1)} m) bơi lệch bờ ${sgn>0?'trái':'phải'}; mở lối an toàn ${viNum(openLane,1)} m phía đối diện (rẽ nhầm phía sát mép cát 1,5 m rất dễ mắc cạn).`,params:{count:6,flockWidth:flockW,sideClearance:openLane,swimSpeed:.3,evadeStart:4,evadeDelay:.4,evadeSpeed:1.2,warningDistance:isPostBoost?55:45}})));
    duckPositions.push(sAt);
    return sAt+12;
  }

  // 1. Fixed Gates on 16–17 m open pockets
  for(const g of spine.gates){
    gateCount++;
    const mirror=((gateCount+(rng()<0.5?0:1))%2)?'left-right':'right-left';
    const gf=push(feature(id,'gate',g.s,g.s+12,{
      mirror,name:`Cửa gắt CG${gateCount} · ${g.s} m`,
      description:`Cửa gắt thứ ${gateCount} trên đoạn mở ${viNum(openWidth,1)} m: hai hàng đá cách 12 m, khe 3 m đổi bên 6 m, hành lang vào 4×10 m; nhánh vòng C¹ R12 rộng ≥6 m, dài hơn ~14 m.`,
      params:{branchStart:g.s-20,branchEnd:g.s+37,branchEndInterpretation:'25 m sau hàng đá thứ hai (s + 12 + 25)',width:3,offset:6,rowSpacing:12,corridorWidth:4,corridorLength:10,branchWidth:6,branchRadius:12,extraDistance:14,current:FLOW.gate,ramp:4,warningDistance:45,cleanContactRequired:true}
    }));
    const pf=push(feature(id,'narrow',g.s-20,g.s+37,{
      key:`GP${gateCount}`,width:openWidth,name:`Đoạn mở cửa gắt · ${viNum(openWidth,1)} m · ${g.s-20}–${g.s+37} m`,
      description:`Đoạn mở ${viNum(openWidth,1)} m quanh cửa gắt CG${gateCount} (từ lòng sông nền ${viNum(width,1)} m) để đặt đủ hai hàng đá và cửa mở 3 m lệch 6 m.`,
      params:{width:openWidth,taper:10,role:'openPocket'}
    }));
    encounters.push({id:`M${id}-GATE-E${gateCount}`,start:g.s-20,end:g.s+37,theme:'gate',name:ENC_NAMES.gate,purpose:'Phối hợp hai vai qua khe 3 m hoặc chủ động rẽ nhánh vòng C¹ R12',featureIds:[gf,pf]});
    segFixed[g.segIndex].push({start:g.s-34,end:g.s+52});
    segThemesList[g.segIndex].add('gate');segCounts[g.segIndex]++;
  }

  // 2. Increased Vortices (2->4 per level = 18 total) with VARIED, UNPREDICTABLE Domino Exits!
  const openVortexBag=shuffle(['vortexLog','vortexRocks','vortexPipeShoal','vortexDucks'],rng);
  let openVortexIdx=0;
  for(const v of spine.vortices){
    const seg=segments[v.segIndex],safeEnd=seg.end-44;
    const [tier,maxSwirl,suctionSpeed,trapLimitSeconds,coreGraceSeconds]=STAGES[id][v.segIndex];
    let rule='Qua được cả lõi. Vào đúng hướng khi có ga và đủ đà để tăng tốc một lần.';
    if(trapLimitSeconds!==null){
      rule='Kẹt đủ '+viNum(trapLimitSeconds,2)+' giây sẽ thua. ';
      if(coreGraceSeconds===null)rule+='Lõi chỉ tính thời gian kẹt.';
      else if(coreGraceSeconds===0)rule+='Chạm lõi là thua.';
      else rule+='Rời lõi trước '+viNum(coreGraceSeconds,2)+' giây.';
    }
    const vy=v.dir==='left'?2.5:-2.5; // 6.0 m from inner bank in 17.0 m pool => EXACT 6.0 m outer escape lane!
    const fs=[];
    fs.push(push(feature(id,'vortex',v.s,null,{
      y:vy,radius:10,name:`Xoáy ${TIERS[tier]} R16 · ${v.s} m`,
      source:mechanics.vortex.source,
      description:`Cua ${v.dir==='left'?'trái':'phải'}, xoay tối đa ${viNum(maxSwirl,2)} m/s, hút ${viNum(suctionSpeed,2)} m/s. ${rule}`,
      params:{tier,trapRadius:5,coreRadius:1.5,suctionSpeed,maxSwirl,trapLimitSeconds,coreGraceSeconds,escapeWidth:6,warningDistance:45,atBendApex:true,bendDirection:v.dir}
    })));
    fs.push(push(feature(id,'narrow',v.s-22,v.s+22,{
      key:`VP${v.s}`,width:17,name:`Vũng xoáy R16 · 17 m · ${v.s-22}–${v.s+22} m`,
      description:`Vũng xoáy rộng 17 m tại đỉnh cua R16 (chuyển mượt 10 m từ sông nền ${viNum(width,1)} m) để giữ chuẩn lối ngoài 6,0 m.`,
      params:{width:17,taper:10,role:'vortexPool'}
    })));

    let vTheme='vortexBend',vEnd=v.s+22,vPurpose='';
    if(v.hasSharpFollow){
      // Sharp counter-bend immediately after vortex exit: randomly pair with outward bend-push OR post-apex offset rock!
      const bs=Math.round(v.followBendStart+4),be=Math.min(safeEnd,Math.round(v.followBendEnd)-2);
      if(rng()<0.65&&be-bs>=22){
        const latBase=+(1.20+(id-1)*0.05).toFixed(2),latSpeed=flowOf(latBase);
        const outerSign=v.followDir==='left'?-1:1;
        const ramp=Math.max(26,Math.ceil(latBase/0.48*10));
        fs.push(push(feature(id,'current',bs,be,{
          key:`VBP${v.s}`,name:`Dòng cua đẩy bờ sau xoáy · ${bs}–${be} m`,
          description:`Combo Domino: ngay sau khi ép ga thoát xoáy R16, xuồng lao vào cua gắt R${v.followRadius} có dòng đẩy bờ ngoài +${viNum(latSpeed,2)} m/s — phải hạ ga và chèo ngược dòng ngay để không đâm lên bờ cát.`,
          params:{role:'bendPush',longitudinal:0,lateral:+(outerSign*latSpeed).toFixed(2),ramp,warningDistance:45,domino:true}
        })));
        vTheme='vortexBend';vEnd=be;
        vPurpose='Combo Domino: tăng tốc thoát xoáy R16 rồi lập tức hãm và chèo ngược dòng đẩy ở cua gắt phản chiều';
      } else {
        const rs=Math.min(safeEnd-4,Math.round(v.followBendStart+22));
        vEnd=addRockPair(rs,1,16,fs,`VR${v.s}`);
        vTheme='vortexRock';
        vPurpose='Combo Domino: thoát xoáy R16 ở tốc độ cao vào cua gắt phản chiều rồi lách đá ngầm sát bờ';
      }
    } else {
      // Open-curve vortex exit (8/18 ≈ 45% of vortices): randomly chain into log, rocks, pipeShoal, or ducks so players NEVER predict what follows a vortex!
      let pick=openVortexBag[openVortexIdx++%openVortexBag.length];
      if(pick==='vortexDucks'&&(duckPositions.some(d=>Math.abs((v.s+30)-d)<70)||v.s+44>safeEnd))pick='vortexLog';
      if(pick==='vortexPipeShoal'&&v.s+54>safeEnd)pick='vortexLog';
      if(pick==='vortexRocks'&&v.s+52>safeEnd)pick='vortexLog';
      if(pick==='vortexLog'){
        vEnd=addLog(Math.min(safeEnd-6,v.s+30),fs,`VL${v.s}`);
        vTheme='vortexLog';
        vPurpose='Combo Domino: thoát lực hút xoáy R16 ở tốc độ cao rồi lập tức né khúc gỗ trôi ngang trên sông hẹp';
      } else if(pick==='vortexRocks'){
        vEnd=addRockPair(v.s+30,2,18,fs,`VRK${v.s}`);
        vTheme='vortexRocks';
        vPurpose='Combo Domino: thoát xoáy R16 tốc độ cao rồi bẻ lái liên hoàn qua 2 hòn đá chữ chi tránh mép cát 1,5 m';
      } else if(pick==='vortexPipeShoal'){
        vEnd=addPipeShoal(v.s+24,28,fs,`VPS${v.s}`);
        vTheme='vortexPipeShoal';
        vPurpose='Combo Domino: rời vũng xoáy lập tức giữ trục 6 m giữa lực đẩy ống xả và bãi cạn đối diện';
      } else {
        vEnd=addDucks(v.s+30,fs,false,width);
        vTheme='vortexDucks';
        vPurpose='Combo Domino: vừa ép ga thoát xoáy R16 phải lập tức hãm gấp để chọn lối tránh đàn 6 vịt';
      }
    }
    encounters.push({id:`M${id}-VORTEX-E${v.s}`,start:v.s-22,end:vEnd,theme:vTheme,name:ENC_NAMES[vTheme],purpose:vPurpose,domino:true,featureIds:fs});
    segFixed[v.segIndex].push({start:v.s-36,end:Math.min(seg.end-40,vEnd+16)});
    segThemesList[v.segIndex].add('vortex');segThemesList[v.segIndex].add(vTheme);segCounts[v.segIndex]++;
  }

  // 3. Dynamic Mixed Domino Combos + Standalone Breathers across ALL 16 Long Marathon Reaches!
  const mustHave=shuffle(['boostSlalom','rapidLog','pipeShoal','buffalo','shoal','rocks','soft4','reverse'],rng);
  const requiredPool=shuffle([
    'rapidLog','shoalLogDomino','pipeRockDomino','rapidPipeShoal','reverseBuffaloRock','rapidDuck','boostSlalom',
    'rocks','buffalo','log','shoal','soft4','rapid','reverse','pipeShoal',
    'rapidLog','shoalLogDomino','pipeRockDomino','rocks','buffalo','rapid','reverse','soft4','log'
  ],rng);
  const usedInLevel=new Set(['gate','vortex']);
  let bagIdx=0;

  // Strictly disjoint monotonic non-weather encounter bands [minNW, maxNW] guarantee 100% cross-seed monotonicity!
  const breathGap=[17,16,15,14,13,13][id-1];
  const minNW=[15,17,20,23,26,29][id-1];
  const maxNW=[16,18,21,24,27,32][id-1];
  let nwPlaced=encounters.length,longCombos=0;

  function canSpace(tok,slotS){
    if(tok==='boostSlalom'){
      const ds=slotS+85;
      if(duckPositions.some(d=>Math.abs(ds-d)<70))return false;
    } else if(tok==='rapidDuck'){
      const ds=slotS+62;
      if(duckPositions.some(d=>Math.abs(ds-d)<70))return false;
    } else if(tok==='buffalo'){
      if(buffaloPositions.some(b=>Math.abs(slotS-b)<56))return false;
    } else if(tok==='reverseBuffaloRock'){
      const bs=slotS+56;
      if(buffaloPositions.some(b=>Math.abs(bs-b)<56))return false;
    }
    return true;
  }

  function pickToken(maxSpan,segThemes,slotS,forceMissing,preferShort){
    const isLong=tok=>['boostSlalom','reverseBuffaloRock','rapidDuck'].includes(tok);
    const fits=tok=>(NEED[tok]||30)<=maxSpan&&canSpace(tok,slotS)&&(!isLong(tok)||longCombos<3||!usedInLevel.has(tok));
    const missing=mustHave.filter(m=>!usedInLevel.has(m));
    if(missing.length&&(forceMissing||rng()<0.78)){
      const ordered=preferShort?missing.slice().sort((a,b)=>(NEED[a]||30)-(NEED[b]||30)):missing;
      for(const m of ordered){if(!segThemes.has(m)&&fits(m))return m;}
      for(const m of ordered){if(fits(m))return m;}
    }
    if(preferShort){
      const shortPool=requiredPool.filter(t=>(NEED[t]||30)<=44);
      for(let tries=0;tries<shortPool.length;tries++){
        const tok=shortPool[(bagIdx+tries)%shortPool.length];
        if(!segThemes.has(tok)&&fits(tok)){bagIdx=(bagIdx+tries+1)%requiredPool.length;return tok;}
      }
      for(let tries=0;tries<shortPool.length;tries++){
        const tok=shortPool[(bagIdx+tries)%shortPool.length];
        if(fits(tok)){bagIdx=(bagIdx+tries+1)%requiredPool.length;return tok;}
      }
    }
    for(let tries=0;tries<requiredPool.length;tries++){
      const tok=requiredPool[(bagIdx+tries)%requiredPool.length];
      if(!segThemes.has(tok)&&fits(tok)){bagIdx=(bagIdx+tries+1)%requiredPool.length;return tok;}
    }
    for(let tries=0;tries<requiredPool.length;tries++){
      const tok=requiredPool[(bagIdx+tries)%requiredPool.length];
      if(fits(tok)){bagIdx=(bagIdx+tries+1)%requiredPool.length;return tok;}
    }
    return fits('soft4')?'soft4':fits('rocks')?'rocks':'log';
  }

  const segOrder=shuffle(segments.map((_,i)=>i),rng);
  const segFreeIntervals=segments.map((seg,si)=>{
    const startBound=Math.max(seg.start+46,si===0?86:seg.start+46),endBound=seg.end-44;
    const blocked=segFixed[si].slice().sort((a,b)=>a.start-b.start),free=[];
    let cur=startBound;
    for(const bl of blocked){if(bl.start-cur>=28)free.push([cur,bl.start]);cur=Math.max(cur,bl.end);}
    if(endBound-cur>=28)free.push([cur,endBound]);
    return free;
  });
  const boostCandidates=segOrder.filter(si=>segFreeIntervals[si].some(([a,b])=>b-a>=114));
  const boostSeg=boostCandidates.length?boostCandidates[Math.floor(rng()*boostCandidates.length)]:segOrder.find(si=>segFreeIntervals[si].some(([a,b])=>b-a>=100));

  for(let ordIdx=0;ordIdx<segOrder.length;ordIdx++){
    const si=segOrder[ordIdx],seg=segments[si];
    const segsLeft=segOrder.length-ordIdx;
    const freeIntervals=segFreeIntervals[si];
    const segThemes=segThemesList[si];
    let slotCounter=0;

    for(let fi=0;fi<freeIntervals.length;fi++){
      const [fa,fb]=freeIntervals[fi];
      let pos=fa;
      while(fb-pos>=28){
        const missingCnt=mustHave.filter(m=>!usedInLevel.has(m)).length;
        const maxPerSeg=[9,10,8,9,10,12][id-1];
        const capHere=maxNW-Math.max(0,segsLeft-1)*2;
        if(segCounts[si]>=5&&nwPlaced>=capHere&&missingCnt===0)break;
        if(segCounts[si]>=maxPerSeg&&(missingCnt===0||segsLeft>1))break;

        const rawAvail=fb-pos;
        const wantBoostHere=(si===boostSeg&&!usedInLevel.has('boostSlalom')&&rawAvail>=100&&canSpace('boostSlalom',Math.round(pos)));
        const jitter=wantBoostHere?0:Math.min(4,Math.max(0,Math.floor((rawAvail-28)*0.08*rng())));
        const s=Math.round(pos+jitter);
        const avail=fb-s;
        if(avail<22)break;

        const needLeft=Math.max(0,minNW-nwPlaced);
        const preferShort=(!wantBoostHere)&&((segsLeft<=2&&needLeft>=2)||(missingCnt>0&&avail<80)||(needLeft>=segsLeft*3));
        const forceMissing=(segsLeft===1&&missingCnt>0)||(missingCnt>=segsLeft*2)||(missingCnt>0&&avail<80);
        const tok=wantBoostHere?'boostSlalom':pickToken(avail,segThemes,s,forceMissing,preferShort);
        const fs=[];
        const add=f=>fs.push(push(f));
        let ce=s,purpose='',isDomino=false;

        if(tok==='boostSlalom'){
          isDomino=true;
          const bLen=30,gap=55,ds=s+bLen+gap,boostW=+(pinchWidth+0.5).toFixed(1),duckOpenW=Math.max(16.5,openWidth);
          const dpEnd=Math.min(fb,ds+20);
          add(feature(id,'narrow',s,s+bLen,{key:'CHUTE',width:boostW,name:`Eo hẹp luồng xuôi · ${viNum(boostW,1)} m · ${s}–${s+bLen} m`,description:`Eo thắt cổ chai ${viNum(boostW,1)} m (nước sâu ${viNum(boostW-2*SHALLOW_EDGE,1)} m giữa hai mép cát 1,5 m): sai mũi ở tốc độ cao rất dễ lao thẳng lên cát.`,params:{width:boostW,taper:10,role:'pinchChute',deepWidth:+(boostW-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'boost',s,s+bLen,{description:`Luồng xuôi ${bLen} m (${viNum(FLOW.boost).replace(/^/,"+")} m/s) qua eo ${viNum(boostW,1)} m mở chuỗi domino: tăng tốc → hãm né đàn vịt → bẻ mũi qua đá ngầm.`,params:{addedCurrent:FLOW.boost,entryRamp:10,exitRamp:10,lookAhead:60,warningDistance:45,chuteWidth:boostW,domino:true}}));
          add(feature(id,'narrow',ds-8,dpEnd,{key:'DP',width:duckOpenW,name:`Đoạn mở đàn vịt · ${viNum(duckOpenW,1)} m · ${ds-8}–${dpEnd} m`,description:`Đoạn mở ${viNum(duckOpenW,1)} m sau luồng xuôi giữ đúng lối tránh ≥9,0 m trước khi thắt lại vào chuỗi đá.`,params:{width:duckOpenW,taper:10,role:'openPocket'}}));
          ce=addDucks(ds,fs,true,duckOpenW);
          if(avail>=132)ce=addRockPair(ds+26,2,18,fs,'BS');
          else if(avail>=114)ce=addRockPair(ds+24,1,16,fs,'BS');
          purpose='Combo Domino: xuyên eo luồng xuôi 10,5 m → hãm né đàn vịt (lối 9 m) → lách ngay đá ngầm khi tốc độ chưa kịp tắt';
        } else if(tok==='rapidLog'){
          isDomino=true;
          add(feature(id,'narrow',s,s+16,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ghềnh ngược · ${viNum(pinchWidth,1)} m · ${s}–${s+16} m`,description:`Eo thắt ${viNum(pinchWidth,1)} m (nước sâu chỉ ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m): ép ga ≥90% mà lệch mũi sẽ lập tức trồi bờ cát.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'rapid',s,s+16,{description:`Ghềnh ngược 16 m (${viNum(FLOW.rapid)} m/s) trong eo ${viNum(pinchWidth,1)} m mở chuỗi domino vào khúc gỗ trôi ngang ngay sau 20 m.`,params:{entry:8,core:2,exit:6,coreCurrent:FLOW.rapid,notAdditiveToBackground:true,warningDistance:45,chuteWidth:pinchWidth,domino:true}}));
          ce=addLog(s+36,fs,'RL');
          purpose='Combo Domino: ép ga ≥90% thoát eo ghềnh 10 m (máy đang nóng, trớn lớn) rồi né ngay khúc gỗ trôi ngang sau 20 m';
        } else if(tok==='rapidPipeShoal'){
          isDomino=true;
          add(feature(id,'narrow',s,s+16,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ghềnh ngược · ${viNum(pinchWidth,1)} m · ${s}–${s+16} m`,description:`Eo thắt ${viNum(pinchWidth,1)} m (nước sâu ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m) ép xuồng vào thẳng cụm ống xả ↔ bãi cạn phía trước.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'rapid',s,s+16,{description:`Ghềnh ngược 16 m (${viNum(FLOW.rapid)} m/s) trong eo ${viNum(pinchWidth,1)} m nối domino ngay sang ống xả + bãi cạn cách 20 m.`,params:{entry:8,core:2,exit:6,coreCurrent:FLOW.rapid,notAdditiveToBackground:true,warningDistance:45,chuteWidth:pinchWidth,domino:true}}));
          ce=addPipeShoal(s+36,30,fs,'RP');
          purpose='Combo Domino: vượt eo ghềnh 10 m rồi giữ thẳng hành lang sạch 6 m giữa ống xả đẩy ngang và bãi cạn';
        } else if(tok==='rapidDuck'){
          isDomino=true;
          const ds=s+16+46;
          add(feature(id,'narrow',s,s+16,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ghềnh ngược · ${viNum(pinchWidth,1)} m · ${s}–${s+16} m`,description:`Eo thắt ${viNum(pinchWidth,1)} m (nước sâu ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m): lệch góc khi vượt ghềnh sẽ trồi cát.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'rapid',s,s+16,{description:`Ghềnh ngược 16 m (${viNum(FLOW.rapid)} m/s) trong eo ${viNum(pinchWidth,1)} m; vừa kéo ga qua ghềnh phải lập tức hãm né đàn vịt phía trước.`,params:{entry:8,core:2,exit:6,coreCurrent:FLOW.rapid,notAdditiveToBackground:true,warningDistance:45,chuteWidth:pinchWidth,domino:true}}));
          ce=addDucks(ds,fs,false,width);
          purpose='Combo Domino: tăng ga cực đại vượt eo ghềnh 10 m rồi hãm tốc né đàn 6 vịt';
        } else if(tok==='reverseBuffaloRock'){
          isDomino=true;
          const bs=s+56,phase=(buffaloCount++%2)?3.5:0,by=+((rng()<0.5?1:-1)*(half-3.2)).toFixed(1);
          const escW=+(half+Math.abs(by)-1.4).toFixed(1);
          add(feature(id,'narrow',s,s+34,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ngược dòng · ${viNum(pinchWidth,1)} m · ${s}–${s+34} m`,description:`Eo hẹp ${viNum(pinchWidth,1)} m (nước sâu ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m) ép dòng ngược ${viNum(FLOW.reverse)} m/s; sai tay lái dễ trồi bờ cát.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'current',s,s+34,{description:`Đoạn ngược dòng ${viNum(FLOW.reverse)} m/s trong eo ${viNum(pinchWidth,1)} m (dốc 34 m) mở chuỗi domino 3 nhịp sang trâu ngầm và đá chữ chi.`,params:{longitudinal:FLOW.reverse,lateral:0,ramp:34,warningDistance:45,chuteWidth:pinchWidth,domino:true}}));
          add(feature(id,'buffalo',bs,null,{y:by,phase,description:`Trâu ngầm ngay sau eo ngược dòng (y = ${viNum(by,1)} m, pha ${viNum(phase,1)} s), báo trước 45 m & bong bóng 1,5 s; lối thoáng ${viNum(escW,1)} m.`,params:{above:4,below:3,period:7,warningTime:1.5,escapeWidth:escW,warningDistance:45,domino:true}}));
          buffaloPositions.push(bs);
          ce=addRockPair(bs+22,2,18,fs,'RBR');
          purpose='Combo Domino 3 nhịp: leo eo ngược dòng 10 m → canh nhịp trâu ngầm → bẻ mũi qua 2 hòn đá chữ chi';
        } else if(tok==='shoalLogDomino'){
          isDomino=true;
          const side=rng()<0.5?'left':'right',depth=width>=14.5?5.0:4.5,esc=+(width-depth).toFixed(1),deepEsc=+(esc-SHALLOW_EDGE).toFixed(1);
          add(feature(id,'shoal',s,s+28,{side,description:`Bãi cạn lấn ${viNum(depth,1)} m trên sông hẹp ${viNum(width,1)} m kèm dòng xiên ${viNum(FLOW.cross).replace(/^/,"+")+" m/s"} (nước sâu còn ${viNum(deepEsc,1)} m) nối domino vào gỗ trôi ngang.`,params:{intrusion:depth,warningDistance:45,escapeWidth:esc,deepWidth:deepEsc,domino:true}}));
          add(feature(id,'current',s,s+28,{key:'LAT',name:`Dòng xiên kéo vào cạn · ${s}–${s+28} m`,description:`Dòng xiên ${viNum(FLOW.cross).replace(/^/,"+")+" m/s"} (dốc 26 m) đẩy thẳng vào bãi cạn bờ ${side==='left'?'trái':'phải'}.`,params:{longitudinal:0,lateral:side==='left'?FLOW.cross:-FLOW.cross,ramp:26,warningDistance:45,domino:true}}));
          ce=addLog(s+46,fs,'SL');
          purpose='Combo Domino: chèo ngược dòng xiên '+viNum(FLOW.cross).replace(/^/,"+")+" m/s"+' né bãi cạn rồi lập tức chuyển hướng né khúc gỗ trôi ngang';
        } else if(tok==='pipeRockDomino'){
          isDomino=true;
          addPipeShoal(s,30,fs,'PR');
          ce=addRockPair(s+48,2,18,fs,'PR');
          purpose='Combo Domino: thoát hành lang sạch 6 m giữa ống xả ↔ bãi cạn rồi lách ngay cụm đá chữ chi';
        } else if(tok==='rocks'){
          const count=avail>=38?3:2;
          ce=addRockPair(s,count,18,fs,'');
          purpose='Đọc cụm đá chữ chi trên sông hẹp ~14 m, giữ mũi gọn tránh trồi mép cát nông 1,5 m';
        } else if(tok==='rapid'){
          add(feature(id,'narrow',s,s+16,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ghềnh ngược · ${viNum(pinchWidth,1)} m · ${s}–${s+16} m`,description:`Eo hẹp ${viNum(pinchWidth,1)} m (nước sâu chỉ ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m): lệch góc khi vượt ghềnh ${viNum(FLOW.rapid)} m/s sẽ trồi ngay lên bờ cát.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'rapid',s,s+16,{description:`Ghềnh ngược 16 m (8/2/6, lõi ${viNum(FLOW.rapid)} m/s) trong eo ${viNum(pinchWidth,1)} m; cần ≥90% ga và giữ mũi cực thẳng tránh dạt cát.`,params:{entry:8,core:2,exit:6,coreCurrent:FLOW.rapid,notAdditiveToBackground:true,warningDistance:45,chuteWidth:pinchWidth}}));
          ce=s+16;
          purpose='Đẩy ga ≥90% giữ thẳng mũi trong eo ghềnh 10 m để không bị dòng xiết đánh trồi bờ cát';
        } else if(tok==='buffalo'){
          const phase=(buffaloCount++%2)?3.5:0,by=+((rng()<0.5?1:-1)*(half-3.2)).toFixed(1);
          const escW=+(half+Math.abs(by)-1.4).toFixed(1);
          add(feature(id,'buffalo',s,null,{y:by,phase,description:`Trâu ngầm sát mép nước nông (y = ${viNum(by,1)} m), trồi 4 s / lặn 3 s (pha ${viNum(phase,1)} s), bong bóng báo 1,5 s và dấu báo 45 m; lối thoáng ${viNum(escW,1)} m.`,params:{above:4,below:3,period:7,warningTime:1.5,escapeWidth:escW,warningDistance:45}}));
          buffaloPositions.push(s);ce=s+4;
          purpose='Quan sát bong bóng báo trồi 1,5 s và né gọn vào luồng nước sâu giữa hai mép cát';
        } else if(tok==='pipeShoal'){
          ce=addPipeShoal(s,30,fs,'');
          purpose='Chống lực đẩy '+viNum(FLOW.pipe).replace(/^/,"+")+" m/s"+' trong hành lang sạch 6 m để không bị ép trồi lên bãi cạn đối diện';
        } else if(tok==='log'){
          ce=addLog(s,fs,'');
          purpose='Đọc quỹ đạo tuần hoàn 12 s của gỗ trôi ngang và đi gọn trong lối thoáng tránh mép cát';
        } else if(tok==='shoal'){
          const side=rng()<0.5?'left':'right',depth=width>=14.5?5.0:4.5,esc=+(width-depth).toFixed(1),deepEsc=+(esc-SHALLOW_EDGE).toFixed(1);
          add(feature(id,'shoal',s,s+28,{side,description:`Bãi cạn lấn ${viNum(depth,1)} m từ bờ ${side==='left'?'trái':'phải'} trên sông hẹp ${viNum(width,1)} m kèm dòng xiên ${viNum(FLOW.cross).replace(/^/,"+")+" m/s"}; nước sâu chỉ còn ${viNum(deepEsc,1)} m.`,params:{intrusion:depth,warningDistance:45,escapeWidth:esc,deepWidth:deepEsc}}));
          add(feature(id,'current',s,s+28,{key:'LAT',name:`Dòng xiên kéo vào cạn · ${s}–${s+28} m`,description:`Dòng xiên ${viNum(FLOW.cross).replace(/^/,"+")+" m/s"} (dốc 26 m) hướng thẳng về bãi cạn bờ ${side==='left'?'trái':'phải'}.`,params:{longitudinal:0,lateral:side==='left'?FLOW.cross:-FLOW.cross,ramp:26,warningDistance:45}}));
          ce=s+28;
          purpose='Chống dòng xiên '+viNum(FLOW.cross).replace(/^/,"+")+" m/s"+' trong luồng nước sâu hẹp 7,5–8,5 m để không bị kéo lên bãi cạn';
        } else if(tok==='soft4'){
          const sgn=rng()<0.5?1:-1;
          add(feature(id,'softGate',s,null,{key:'A',width:4,y:2.5*sgn,name:`Phao mềm 1/2 · ${s} m`,description:`Cổng phao mềm rộng 4 m đầu tiên trên sông hẹp ${viNum(width,1)} m; bẻ lái quá tay dễ chạm mép cát.`,params:{harmless:true,warningDistance:45}}));
          add(feature(id,'softGate',s+12,null,{key:'B',width:4,y:-2.5*sgn,name:`Phao mềm 2/2 · ${s+12} m`,description:'Cổng phao mềm rộng 4 m thứ hai lệch ngang 5 m sau 12 m để luyện nhịp bẻ mũi gọn trên sông hẹp.',params:{harmless:true,warningDistance:45}}));
          ce=s+14;
          purpose='Phối hợp chèo + ga bẻ mũi gọn qua cặp phao mềm lệch 5 m không dạt mép cát';
        } else {
          add(feature(id,'narrow',s,s+34,{key:'CHUTE',width:pinchWidth,name:`Eo siêu hẹp ngược dòng · ${viNum(pinchWidth,1)} m · ${s}–${s+34} m`,description:`Eo hẹp ${viNum(pinchWidth,1)} m (nước sâu chỉ ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m): giữ thẳng mũi trong dòng ngược ${viNum(FLOW.reverse)} m/s để không dạt lên bờ cát.`,params:{width:pinchWidth,taper:10,role:'pinchChute',deepWidth:+(pinchWidth-2*SHALLOW_EDGE).toFixed(1)}}));
          add(feature(id,'current',s,s+34,{description:`Đoạn ngược dòng ${viNum(FLOW.reverse)} m/s trong eo ${viNum(pinchWidth,1)} m (dốc 34 m); cần tăng ga ổn định và giữ thẳng mũi.`,params:{longitudinal:FLOW.reverse,lateral:0,ramp:34,warningDistance:45,chuteWidth:pinchWidth}}));
          ce=s+34;
          purpose='Điều ga ổn định và giữ thẳng mũi qua eo ngược dòng 10 m tránh trồi bờ cát';
        }

        usedInLevel.add(tok);
        if(['boostSlalom','reverseBuffaloRock','rapidDuck'].includes(tok))longCombos++;
        segThemes.add(tok);
        segCounts[si]++;
        nwPlaced++;
        slotCounter++;
        const encStart=Math.min(...fs.map(fid=>features.find(x=>x.id===fid).s));
        encounters.push({id:`M${id}-E${si+1}-${slotCounter}`,start:encStart,end:ce,theme:tok,name:ENC_NAMES[tok]||tok,purpose,domino:isDomino,featureIds:fs});
        pos=ce+breathGap;
      }
    }
  }

  // 4. RANDOM OUTER-PUSH BEND CURRENTS (proportional 35%->45% of eligible bends, NEVER stacking on pipe/ducks/rapids/boosts/currents!)
  const gatesFs=features.filter(f=>f.type==='gate');
  const vortexFs=features.filter(f=>f.type==='vortex');
  const flowBlocked=features.filter(f=>['current','rapid','boost','pipe','ducks'].includes(f.type)).map(fl=>({
    s:fl.type==='pipe'?fl.s-10:fl.s-8,
    end:fl.type==='pipe'?fl.s+10:(fl.end??fl.s)+8
  }));
  const tightCands=shuffle(bends.filter(b=>b.radius!==16&&b.radius<=36&&(b.end-b.start)>=24),rng);
  const medCands=shuffle(bends.filter(b=>b.radius>36&&b.radius<=68&&(b.end-b.start)>=28),rng);
  const candidateBends=[...tightCands,...medCands];
  const bendRatio=[0.35,0.37,0.39,0.41,0.43,0.45][id-1];
  const wantBendPush=Math.max(4,Math.min(13,Math.round(candidateBends.length*bendRatio)));
  let bendPushCount=0;
  for(const b of candidateBends){
    if(bendPushCount>=wantBendPush)break;
    const seg=segments.find(q=>overlaps(b.start,b.end,q.start+46,q.end-44));
    if(!seg)continue;
    const lo=Math.max(Math.round(b.start),seg.start===30?78:seg.start+46);
    const hi=Math.min(Math.round(b.end),seg.end-44);
    if(hi-lo<24)continue;
    const len=Math.min(34,Math.max(24,Math.round((hi-lo)*0.65)));
    const tries=[];
    for(let ws=lo;ws<=hi-len;ws+=8){
      const we=ws+len;
      if(gatesFs.some(g=>overlaps(ws,we,g.params.branchStart-14,g.params.branchEnd+14)))continue;
      if(vortexFs.some(v=>overlaps(ws,we,v.s-26,v.s+26)))continue;
      if(flowBlocked.some(fl=>overlaps(ws,we,fl.s,fl.end)))continue;
      tries.push([ws,we]);
    }
    if(!tries.length)continue;
    const [bs,be]=tries[Math.floor(rng()*tries.length)];
    const latBase=Math.min(1.45,+(1.15+(id-1)*0.05+(rng()*0.05)).toFixed(2)),latSpeed=flowOf(latBase);
    const outerSign=b.direction==='left'?-1:1; // left bend pushes outward toward right bank (-y); right bend toward left bank (+y)!
    const ramp=Math.max(26,Math.ceil(latBase/0.48*10));
    const bf=push(feature(id,'current',bs,be,{
      key:`BP${++bendPushCount}`,name:`Dòng đẩy bờ cua R${Math.round(b.radius)} · ${bs}–${be} m`,
      description:`Dòng cua mạnh +${viNum(latSpeed,2)} m/s xuất hiện ngẫu nhiên tại khúc cua ${b.direction==='left'?'trái':'phải'} R${Math.round(b.radius)} m (dốc ${ramp} m), đẩy thẳng xuồng về bờ cát ngoài — phải chèo ngược chiều dòng mới không bị trồi lên cát.`,
      params:{role:'bendPush',longitudinal:0,lateral:+(outerSign*latSpeed).toFixed(2),ramp,warningDistance:45,bendRadius:b.radius,bendDirection:b.direction}
    }));
    flowBlocked.push({s:bs-8,end:be+8});
    encounters.push({id:`M${id}-BENDPUSH-E${bendPushCount}`,start:bs,end:be,theme:'bendPush',name:ENC_NAMES.bendPush,purpose:'Đọc mũi tên dòng cua và chèo ngược hướng đẩy để giữ thân xuồng không trồi lên bờ cát ngoài',featureIds:[bf]});
  }

  // 5. RANDOMIZED LAYERED WEATHER spreading across ALL long reaches (avoiding 10 m pinch chutes & R16 vortices!)
  const buffalos=features.filter(f=>f.type==='buffalo');
  const pinchNarrows=features.filter(f=>f.type==='narrow'&&f.params?.role!=='openPocket');
  const realHazards=features.filter(f=>['gate','rock','rapid','pipe','shoal','log','ducks','current'].includes(f.type));
  const segWeatherCnt=segments.map(()=>0);
  const segHasKind={rain:new Set(),wind:new Set()};
  const wantRain=id<=2?2:3,wantWind=id<=2?2:3;
  let rainCount=0,windCount=0,waveCount=0;

  function placeWeather(kind,want,maxPerSeg){
    for(const si of shuffle(segments.map((_,i)=>i),rng)){
      if((kind==='rain'?rainCount:windCount)>=want)break;
      if(segWeatherCnt[si]>=maxPerSeg||segHasKind[kind].has(si))continue;
      const seg=segments[si],safeEnd=seg.end-44,safeStart=Math.max(seg.start+20,si===0?42:seg.start+20);
      const winLen=kind==='rain'?88:62;
      const candidates=[];
      for(let ws=safeStart;ws<=safeEnd-50;ws+=12){
        const we=Math.min(safeEnd,ws+winLen);
        if(we-ws<48)continue;
        if(kind==='rain'){
          if(buffalos.some(b=>overlaps(ws,we,b.s-12,b.s+12)))continue;
          if(vortexFs.some(v=>overlaps(ws,we,v.s-28,v.s+28)))continue;
        } else {
          if(pinchNarrows.some(n=>overlaps(ws,we,n.s-4,n.end+4)))continue;
          if(vortexFs.some(v=>overlaps(ws,we,v.s-28,v.s+28)))continue;
        }
        const hits=realHazards.filter(h=>overlaps(ws,we,h.s,h.end??h.s));
        if(hits.length>=1)candidates.push({ws,we,hits:hits.length});
      }
      if(!candidates.length)continue;
      const pick=candidates[Math.floor(rng()*candidates.length)];
      if(kind==='rain'){
        const rf=push(feature(id,'rain',pick.ws,pick.we,{
          description:`Mưa kéo dài ${pick.we-pick.ws} m phủ lên ${pick.hits} mối nguy, làm mờ nền còn 60% (báo trước 5 s) nhưng dấu cảnh báo 45/55 m vẫn nổi rõ.`,
          params:{visibility:.6,waveExtra:.05,stormWarning:5,warningDistance:45,coveredHazards:pick.hits}
        }));
        encounters.push({id:`M${id}-RAIN-E${++rainCount}`,start:pick.ws,end:pick.we,theme:'rain',name:ENC_NAMES.rain,purpose:'Đọc dấu cảnh báo và xử lý chuỗi chướng ngại xuyên màn mưa',featureIds:[rf]});
      } else {
        const force=75+Math.min(60,(id-1)*12);
        const dir=rng()<0.5?'left':'right';
        const wf=push(feature(id,'wind',pick.ws,pick.we,{
          description:`Gió xiên ${force} N hướng bờ ${dir==='left'?'trái':'phải'} (tăng/giảm 3 s) phủ lên ${pick.hits} mối nguy trên sông hẹp ${viNum(width,1)} m (tránh eo 10 m & xoáy R16); không bù chèo kịp sẽ bị đẩy lên mép cát 1,5 m.`,
          params:{forceN:force,direction:dir,warningDistance:45,rampSeconds:3,coveredHazards:pick.hits}
        }));
        encounters.push({id:`M${id}-WIND-E${++windCount}`,start:pick.ws,end:pick.we,theme:'wind',name:ENC_NAMES.wind,purpose:'Bù lực gió ngang trên sông hẹp ~14 m để không bị thổi trồi bờ cát',featureIds:[wf]});
      }
      segWeatherCnt[si]++;
      segHasKind[kind].add(si);
    }
  }
  placeWeather('rain',wantRain,1);
  placeWeather('wind',wantWind,1);
  if(rainCount<wantRain)placeWeather('rain',wantRain,2);
  if(windCount<wantWind)placeWeather('wind',wantWind,2);
  if(rainCount<wantRain)placeWeather('rain',wantRain,3);
  if(windCount<wantWind)placeWeather('wind',wantWind,3);

  for(const si of shuffle(segments.map((_,i)=>i),rng)){
    if(waveCount>=2)break;
    const seg=segments[si],ws=Math.max(seg.start+24,si===0?46:seg.start+24),we=Math.min(seg.end-44,ws+60);
    if(we-ws>=40){
      push(feature(id,'waves',ws,we,{
        description:'Sóng mặt nước cao 0,15 m giúp đọc hướng gió/dòng; chỉ có hình và tiếng, không gây Độ sốc (QĐ-36).',
        params:{height:.15,wavelength:6,visualOnly:true,shock:0}
      }));
      waveCount++;
    }
  }

  // 6. HARMLESS PROPS: strictly disjoint from ALL active hazards, gates, boosts, narrow stretches
  const avoidProps=features.filter(f=>['gate','boost','rapid','vortex','pipe','shoal','ducks','buffalo','log','rock','narrow'].includes(f.type)).map(f=>{
    if(f.type==='gate')return [f.params.branchStart-6,f.params.branchEnd+6];
    const r=f.type==='vortex'?16:f.type==='pipe'?10:f.type==='rock'?4:6;
    return [f.s-r,(f.end??f.s)+r];
  });
  let propKind=Math.floor(rng()*3);
  for(let si=0;si<segments.length;si++){
    const seg=segments[si];
    let placedInSeg=0;
    for(let ps=seg.start+14;ps<=seg.end-68;ps+=22){
      if(placedInSeg>=2)break;
      const pe=ps+22;
      if(avoidProps.some(([a,b])=>overlaps(ps,pe,a,b)))continue;
      const pk=propKind++%3;
      if(pk===0)push(feature(id,'hyacinth',ps,pe,{description:'Lục bình trôi vô hại ở khoảng trống giúp đọc hướng dòng chảy, chạm không ảnh hưởng xuồng.',params:{harmless:true,velocityEffect:0,shock:0,anger:0}}));
      else if(pk===1)push(feature(id,'net',ps,pe,{description:'Phao trắng lưới cá vô hại viền hành lang nước sạch 6 m trên sông hẹp, không đặt đè lên cửa hay luồng xuôi.',params:{harmless:true,velocityEffect:0,shock:0,anger:0,minCorridor:6}}));
      else push(feature(id,'raft',ps+10,null,{y:+((rng()<0.5?1:-1)*(half-2.2)).toFixed(1),description:'Bè chuối vô hại trôi chậm sát mép nước nông dùng làm mốc căn tỉ lệ thân xuồng 5,5 m trên sông hẹp.',params:{harmless:true,driftSpeed:.3,velocityEffect:0,shock:0,anger:0}}));
      avoidProps.push([ps-4,pe+4]);
      placedInSeg++;
    }
  }

  if(id===1)easeFirstReach(features,encounters,bends,sections.find(q=>q.kind==='rest'));
  features.sort((a,b)=>a.s-b.s);
  encounters.sort((a,b)=>a.start-b.start);

  // 7. PER-BAND TIMING MODEL calibrated for 10-rest marathon reaches (exact 0 s breakdown parity, 60–90 min envelope!)
  const restCount=sections.filter(q=>q.kind==='rest').length;
  const playableLength=segments.reduce((acc,q)=>acc+(q.end-q.start),0);
  const tightBends=bends.filter(b=>b.radius<=28).length;
  const nGates=features.filter(f=>f.type==='gate').length;
  const nRapids=features.filter(f=>f.type==='rapid').length;
  const nVortices=features.filter(f=>f.type==='vortex').length;
  const nBoosts=features.filter(f=>f.type==='boost').length;
  const nDucks=features.filter(f=>f.type==='ducks').length;
  const nBuffalos=features.filter(f=>f.type==='buffalo').length;
  const nPipes=features.filter(f=>f.type==='pipe').length;
  const nLogs=features.filter(f=>f.type==='log').length;
  const nReverse=features.filter(f=>f.type==='current'&&(f.params.longitudinal||0)<0).length;
  const nBendPush=features.filter(f=>f.type==='current'&&f.params?.role==='bendPush').length;
  const nRocks=features.filter(f=>f.type==='rock').length;
  const nShoalSolo=encounters.filter(e=>e.theme==='shoal'||e.theme==='shoalLogDomino').length;
  const nWeather=encounters.filter(e=>e.theme==='rain'||e.theme==='wind').length;
  const nDomino=encounters.filter(e=>e.domino).length;
  const nNonWeather=encounters.length-nWeather;

  const travelSeconds=Math.round(length/3.8);
  const slowdownSeconds=Math.round(Math.max(0,nGates*5.0+nRapids*4.0+nVortices*4.2+nReverse*2.6+nBendPush*1.25+nDucks*2.0+nBuffalos*1.6+nPipes*1.4+nLogs*1.5+nRocks*0.8+nShoalSolo*1.1+nWeather*1.4+tightBends*1.0-nBoosts*4.0));
  const stationSeconds=restCount*7+10;
  const cleanSeconds=travelSeconds+slowdownSeconds+stationSeconds;

  const effWeight=nNonWeather+nWeather*0.45;
  const studyLowSeconds=Math.round(effWeight*(0.75+0.12*id));
  const studyHighSeconds=Math.round(effWeight*(1.45+0.24*id));
  const effSpeed=length/(travelSeconds+slowdownSeconds);
  const avgSegSeconds=(playableLength/segments.length)/effSpeed*0.50;
  const retryLowCount=[0.0,0.05,0.12,0.20,0.32,0.45][id-1];
  const retryHighCount=[0.42,0.68,1.05,1.35,1.68,2.05][id-1];
  const retryLowSeconds=Math.round(avgSegSeconds*retryLowCount);
  const retryHighSeconds=Math.round(avgSegSeconds*retryHighCount);

  const lowMinutes=+((cleanSeconds+studyLowSeconds+retryLowSeconds)/60).toFixed(1);
  const highMinutes=+((cleanSeconds+studyHighSeconds+retryHighSeconds)/60).toFixed(1);
  const centralMinutes=+((lowMinutes+highMinutes)/2).toFixed(2);
  const timing={
    cleanSeconds,
    firstRunMinutes:[lowMinutes,highMinutes],
    centralMinutes,
    breakdown:{
      travelSeconds,slowdownSeconds,stationSeconds,
      studyLowSeconds,studyHighSeconds,
      retryLowCount,retryHighCount,
      retryLowSeconds,retryHighSeconds
    },
    assumptions:'Đi sạch = di chuyển nền 3,80 m/s + giảm tốc theo từng cửa/ghềnh/xoáy/dòng cua đẩy bờ/vịt/trâu/ống xả/gỗ/đá/thời tiết/cua gắt (−4 s mỗi luồng xuôi) + dừng trạm 7 s/trạm (1–2 trạm/màn) và bến 10 s. Thử lại tính 50% chiều dài chặng dài (593–805 m) theo tốc độ hiệu dụng từng màn.'
  };

  const deadline=Math.round(cleanSeconds*1.4);
  const notes=[
    `Bố cục v0.9 (Seed #${seed}): sông siêu hẹp ${viNum(width,1)} m (eo dòng mạnh ${viNum(pinchWidth,1)} m · đoạn mở ${viNum(openWidth,1)} m · mép cát nông 1,5 m ⇒ nước sâu eo chỉ ${viNum(pinchWidth-2*SHALLOW_EDGE,1)} m), chỉ còn ${restCount} trạm nghỉ với ${segments.length} chặng dài ~${Math.round(playableLength/segments.length)} m.`,
    `Tăng áp lực liên hoàn: ${nVortices} xoáy nước R16 (đầu ra đa dạng: nối cua gắt hoặc nối gỗ/đá/vịt/ống xả), ${nDomino} chuỗi Combo Domino, ${nBendPush} khúc cua có dòng đẩy bờ ngẫu nhiên và ${nNonWeather} cụm chướng ngại + ${nWeather} lớp thời tiết.`,
    `Mọi vùng đệm 40 m trước trạm nghỉ/bến đến đều sạch hoàn toàn (tính cả biên nhánh vòng cửa gắt); gió tránh eo 10 m & xoáy R16, mưa không chồng trâu/xoáy.`,
    `Giờ hẹn đề xuất (${Math.floor(deadline/60)}:${String(deadline%60).padStart(2,'0')}) áp dụng cho 1 lượt chạy thắng liên tục (1,4× đi sạch), khác với ngân sách lần đầu đã cộng học cơ chế và thử lại các chặng dài.`
  ];
  if(id===1)notes.unshift('Lòng sông mở đầu rộng 17 m ngoài các eo, cua thường R90 trở lên đến hết trạm 735–765 m. Hai cặp phao tính làn và tốc độ. Dòng ngang từ bãi cạn và cua còn 25%.');

  return {
    id,name:spine.name,subtitle:spine.subtitle,length,width,pinchWidth,openWidth,shallowEdge:SHALLOW_EDGE,baseFlow:FLOW.base,
    deadline,standardTime:cleanSeconds,sections,features,encounters,bends,notes,timing,
    seed,mixedAllMechanics:true
  };
}

function buildCampaign(seed=DEFAULT_SEED){
  const cleanSeed=(Math.abs(Math.floor(Number(seed)||DEFAULT_SEED))%99999999)||DEFAULT_SEED;
  const levels=SPINES.map(sp=>createLevel(sp,cleanSeed));
  const totalLength=levels.reduce((a,l)=>a+l.length,0);
  const cleanMinutes=+(levels.reduce((a,l)=>a+l.timing.cleanSeconds,0)/60).toFixed(1);
  const firstLow=+levels.reduce((a,l)=>a+l.timing.firstRunMinutes[0],0).toFixed(1);
  const firstHigh=+levels.reduce((a,l)=>a+l.timing.firstRunMinutes[1],0).toFixed(1);
  const central=+levels.reduce((a,l)=>a+l.timing.centralMinutes,0).toFixed(1);
  const campaign={
    name:'Sáu màn sông siêu hẹp & Combo Domino v0.9',
    seed:cleanSeed,
    targetMinutes:[60,90],
    totalLength,
    encounterCount:levels.reduce((a,l)=>a+l.encounters.length,0),
    timing:{
      cleanMinutes,
      firstRunMinutes:[firstLow,firstHigh],
      centralMinutes:central,
      assumptions:'12 km trên lòng sông siêu hẹp trung bình ~14 m (eo 10 m, đoạn mở 16–17 m, cát nông 1,5 m hai bờ) với 10 trạm nghỉ (16 chặng dài 593–805 m), 18 xoáy R16 và chuỗi Combo Domino. Thời gian đi sạch tính theo băng tốc độ nền 3,80 m/s cộng giảm tốc từng cơ chế/dòng cua đẩy bờ/cua gắt, trừ luồng xuôi và cộng dừng trạm. Thử lại tính 50% chiều dài chặng dài (0–0,42 lượt ở M1 đến 0,45–2,05 lượt ở M6). Nếu tốc độ thực tế giảm xuống 2,7 m/s hoặc mắc cạn/lặp chặng nhiều hơn dự tính, tổng có thể vượt 90 phút. Đây là mô hình thiết kế, chưa phải số đo người chơi thật.'
    }
  };
  const conflicts=[
    {id:'V10-01',severity:'material',levels:[1,2,3,4,5,6],location:'Hệ số dòng nước v0.10',sourceRules:'Chỉ đạo của chủ dự án ngày 2026-12-24',issue:'Dòng nước v0.9 chưa đủ gây mất lái; giới hạn đổi dòng ≤0,5 m/s mỗi 10 m và trần dòng cua 1,45 m/s cản việc tăng dòng.',demoDecision:'Nhân '+viNum(FLOW_SCALE)+' cho dòng nền, ghềnh, luồng xuôi, ngược dòng, dòng xiên, dòng cua, ống xả và cửa gắt. Xoáy chuyển sang thông số riêng theo chặng. Bỏ hai giới hạn trên. Giữ nguyên bề rộng sông và vị trí vật cản.'},
    {id:'V09-01',severity:'material',levels:[1,2,3,4,5,6],location:'Sông siêu hẹp ~14 m (eo 10 m, mở 16–17 m), cắt còn 1–2 trạm nghỉ, dòng cua đẩy bờ ngẫu nhiên & 18 xoáy nối Combo Domino',sourceRules:'Chỉ đạo v0.9 của chủ dự án (nâng độ khó, kéo dài mạch chơi liên tục giữa checkpoint, tránh lặp lại đầu ra xoáy)',issue:'Bản cũ có 22 trạm nghỉ khiến mỗi chặng chỉ ~350 m bị ngắt quãng, ít xoáy (9) và sông 15–18 m vẫn có thể siết thêm.',demoDecision:'Thu hẹp sông nền trung bình ~14 m (15→13,5 m), eo dòng mạnh 10–10,5 m (nước sâu chỉ 7–7,5 m), đoạn mở cửa/xoáy/vịt 16–17 m, cắt còn 10 trạm nghỉ (16 chặng dài 593–805 m), thêm dòng cua đẩy bờ ngẫu nhiên ở ~45% khúc cua và tăng lên 18 xoáy R16 với đầu ra domino đa dạng (cua gắt đẩy bờ / gỗ / đá / vịt / ống xả) cùng nhiều chuỗi Combo Domino khác nhau.'},
    {id:'V08-01',severity:'material',levels:[1,2,3,4,5,6],location:'Mép cát nông liên tục & điều chỉnh ngưỡng gió theo sông hẹp',sourceRules:'Chỉ đạo v0.8–v0.9 của chủ dự án, điều chỉnh dải rộng 18–30 m & ngưỡng gió ≥20 m của v0.5',issue:'Lòng sông hẹp hơn ngưỡng v0.5 để tạo rủi ro trồi bờ cát thực sự khi điều hướng sai.',demoDecision:'Phủ dải cát nông 1,5 m dọc cả hai bờ, giữ đầy đủ lối tránh ≥6 m (≥9 m sau luồng xuôi), giữ vũng xoáy R16 rộng 17 m (lối ngoài đúng 6,0 m) và giữ gió tránh eo 10 m cùng xoáy R16.'},
    {id:'V07-01',severity:'material',levels:[1,2,3,4,5,6],location:'Trộn ngẫu nhiên toàn cơ chế trên cả 6 màn',sourceRules:'Chỉ đạo v0.7 của chủ dự án, thay cấu trúc chia cơ chế theo từng màn của tab 5.8',issue:'Bản đặc tả v0.5 tách mỗi màn một nhóm cơ chế riêng. Chủ dự án yêu cầu mọi màn và mọi chặng đều trộn ngẫu nhiên toàn bộ cơ chế.',demoDecision:'Dùng bộ sinh ngẫu nhiên theo Seed (#20261223 mặc định, đổi trực tiếp trên UI) xáo trộn thứ tự chặng, chuỗi domino, đầu ra xoáy, dòng cua đẩy bờ và thời tiết.'},
    {id:'V07-02',severity:'material',levels:[1,2,3,4,5,6],location:'Dự báo 60–90 phút lần đầu',sourceRules:'Mục tiêu chiến dịch của chủ dự án',issue:'Chưa có bản dựng vật lý đầy đủ và chưa đo qua cặp người chơi thật để xác nhận tần suất mắc cạn và số lượt thử lại trên chặng dài 600–800 m.',demoDecision:'Công khai chi tiết công thức đi sạch theo băng tốc độ + học/thử lại trong bảng thời gian và cảnh báo độ nhạy ở 2,7 m/s; cần playtest để hiệu chỉnh.'},
    {id:'SRC-QD65-B147',severity:'minor',levels:[1,2,3,4,5,6],location:'Cách đo vùng đệm 40 m và báo trước 45/55 m',sourceRules:'QĐ-65 (từ mũi xuồng tới mép va chạm gần nhất) vs B-147 (tính theo tâm mốc)',issue:'Hai điều khoản trong nguồn v0.5 định nghĩa mốc đo khoảng cách hơi khác nhau (~3–4 m).',demoDecision:'Bản v0.9 tiếp tục áp chuẩn chặt hơn (QĐ-65: cộng mũi 2,75 m + bán kính vật cản + toàn bộ biên nhánh vòng cửa gắt) để bảo đảm không vi phạm theo cả hai cách đo.'},
    {id:'SRC-GATE-REJOIN',severity:'minor',levels:[1,2,3,4,5,6],location:'Điểm nhập nhánh vòng cửa gắt (s + 25 vs s + 12 + 25)',sourceRules:'5.6 · B-170 / B-186 (nhập sau cửa 25 m)',issue:'Nguồn ghi "nhập sau cửa 25 m" có thể hiểu là 25 m sau hàng đá 1 hoặc sau hàng đá 2.',demoDecision:'Chọn cách hiểu an toàn hơn (s + 37 m, đường cong C¹ R12 dài hơn ~14 m) để đủ chỗ nhập dòng êm.'}
  ];
  const sources=[
    {id:'spec',title:'Đặc tả v0.5, tab 5 Màn chơi (hệ cơ chế & ngưỡng an toàn)',url:'https://claude.ai/artifact/7hv9U1bXA6wGgfki6GLBX2#3e16bfed-8179'},
    {id:'glossary',title:'Sổ tay và demo thuật ngữ lái xuồng',url:'https://claude.ai/artifact/SnEaGUps3MdtnwmmBKUWwK'},
    {id:'archive',title:'Bản lưu trữ tọa độ v0.5 nguyên bản (src/map/archive/levels-source-v05.js)',url:'./archive/levels-source-v05.js'}
  ];
  return {
    version:`v0.10 · dòng nước ×${viNum(FLOW_SCALE)} · xoáy theo chặng · sông siêu hẹp ~14 m & Combo Domino (Seed #${cleanSeed})`,
    seed:cleanSeed,
    defaultSeed:DEFAULT_SEED,
    coordinateSystem:{s:'mét dọc theo đường giữa sông từ bến đi',y:'mét ngang, dương = trái khi đi xuôi dòng',scene:'tích phân cung tròn chính xác theo mét'},
    levels,mechanics,sources,conflicts,campaign,
    buildCampaign
  };
}

globalThis.MAP_DATA=buildCampaign(DEFAULT_SEED);
})();
