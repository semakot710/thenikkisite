export async function resolve(specifier,context,next){
 if(specifier.startsWith('.')&&!specifier.match(/\.[a-z]+$/))return next(specifier+'.ts',context);
 return next(specifier,context);
}
