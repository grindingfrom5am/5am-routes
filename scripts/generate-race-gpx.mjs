import fs from 'node:fs';
const courses=JSON.parse(fs.readFileSync('./src/features/routes/domain/courses.json','utf8'));
for(const [id,points] of Object.entries(courses))fs.writeFileSync('public/gpx/'+id+'.gpx','<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="5am.routes" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+id+'</name><trkseg>'+points.map(([lon,lat])=>'<trkpt lat="'+lat+'" lon="'+lon+'"/>').join('')+'</trkseg></trk></gpx>');
