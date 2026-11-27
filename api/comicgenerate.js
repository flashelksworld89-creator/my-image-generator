import { InferenceClient } from "@huggingface/inference";
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const {prompt,provider="huggingface"}=req.body||{};
 if(typeof prompt!=="string"||!prompt.trim()||prompt.length>12000)return res.status(400).json({error:"Invalid prompt"});
 try{
 if(provider==="cloudflare"){
 const {CF_ACCOUNT_ID,CF_AI_TOKEN,CF_COMIC_ENABLED}=process.env;
 if(CF_COMIC_ENABLED!=="true"||!CF_ACCOUNT_ID||!CF_AI_TOKEN)return res.status(503).json({error:"Cloudflare is not enabled. Configure the account and token in Vercel."});
 const r=await fetch("https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(CF_ACCOUNT_ID)+"/ai/run/@cf/black-forest-labs/flux-1-schnell",{method:"POST",headers:{Authorization:"Bearer "+CF_AI_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({prompt,steps:4})});
 if(!r.ok)return res.status(502).json({error:"Cloudflare request failed ("+r.status+"). Check quota and configuration."});
 const data=await r.json();if(typeof data.result?.image!=="string")throw Error("No image returned");
 res.setHeader("Content-Type","image/jpeg");return res.send(Buffer.from(data.result.image,"base64"));
 }
 if(provider!=="huggingface")return res.status(400).json({error:"Provider unavailable"});
 if(!process.env.HF_TOKEN)return res.status(503).json({error:"Hugging Face token not configured"});
 const image=await new InferenceClient(process.env.HF_TOKEN).textToImage({model:"black-forest-labs/FLUX.1-schnell",inputs:prompt});
 res.setHeader("Content-Type",image.type||"image/png");return res.send(Buffer.from(await image.arrayBuffer()));
 }catch(e){return res.status(502).json({error:"Image provider failed. Check configuration and quota."})}
}