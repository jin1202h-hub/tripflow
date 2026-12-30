const http = require("node:http");
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "https://jin1202h-hub.github.io";
const PORT = process.env.PORT || 10000;
const API_URL = process.env.AI_API_URL;
const API_KEY = process.env.AI_API_KEY;
const MODEL = process.env.AI_MODEL;
const server = http.createServer(async (req,res)=>{
  const origin=req.headers.origin||"";
  res.setHeader("Vary","Origin");
  if(origin===ALLOWED_ORIGIN){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Access-Control-Allow-Headers","Content-Type");res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");}
  if(req.method==="OPTIONS"){res.writeHead(204);return res.end();}
  if(req.url==="/health"&&req.method==="GET"){res.writeHead(200,{"Content-Type":"application/json"});return res.end(JSON.stringify({ok:true,configured:!!(API_URL&&API_KEY&&MODEL)}));}
  if(req.url!=="/api/chat"||req.method!=="POST"){res.writeHead(404);return res.end("Not found");}
  if(origin!==ALLOWED_ORIGIN){res.writeHead(403);return res.end("Origin not allowed");}
  if(!API_URL||!API_KEY||!MODEL){res.writeHead(503,{"Content-Type":"application/json"});return res.end(JSON.stringify({error:"AI provider is not configured"}));}
  let raw="";for await(const chunk of req)raw+=chunk;
  if(raw.length>20000){res.writeHead(413);return res.end("Request too large");}
  let body;try{body=JSON.parse(raw);}catch{res.writeHead(400);return res.end("Invalid JSON");}
  const message=String(body.message||"").slice(0,6000);
  if(!message){res.writeHead(400);return res.end("Message required");}
  const system="You are TRIPFLOW AI TRAVEL ASSISTANT. Respond in Korean unless asked otherwise. Help plan travel, but never invent live prices, flight availability, visa rules, promotions, or official facts. Clearly mark estimates and direct users to official providers for confirmation. If proposing an itinerary, include a JSON itinerary array only when you can provide practical date/time/title/place/type fields. Never claim a booking was made.";
  try{
    const upstream=await fetch(API_URL,{method:"POST",headers:{"Authorization":"Bearer "+API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:MODEL,messages:[{role:"system",content:system},{role:"user",content:message}],temperature:0.4})});
    const data=await upstream.json();if(!upstream.ok)throw new Error(data.error?.message||"AI provider error "+upstream.status);
    const reply=data.choices?.[0]?.message?.content||"AI 응답을 받지 못했습니다.";
    res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify({reply,itinerary:[]}));
  }catch(err){res.writeHead(502,{"Content-Type":"application/json"});res.end(JSON.stringify({error:err.message}));}
});
server.listen(PORT,"0.0.0.0",()=>console.log("TRIPFLOW AI proxy listening on "+PORT));
