// لا تعرض المنصة منتجات افتراضية أو غير معتمدة؛ تضاف المنتجات بعد ربط قاعدة البيانات وموافقة الإدارة.
const products = [];
let activeCategory="all", searchTerm="", cart=JSON.parse(localStorage.getItem("mk-cart")||"[]");
const grid=document.getElementById("productGrid");
const mad=n=>`${n.toFixed(2)} د.م.`;
function renderProducts(){
 let list=products.filter(p=>(activeCategory==="all"||p.category===activeCategory)&&(`${p.name} ${p.label}`).includes(searchTerm));
 const sort=document.getElementById("sortSelect")?.value;
 if(sort==="low")list.sort((a,b)=>a.price-b.price); if(sort==="high")list.sort((a,b)=>b.price-a.price);
 grid.innerHTML=list.length?list.map(p=>`<article class="product-card"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="product-tag">${p.tag}</span></div><div class="product-info"><small>${p.label}</small><h3>${p.name}</h3><div class="product-meta"><b>${mad(p.price)}</b><span>عينة تصميم</span></div><button class="add-button" data-add="${p.id}">أضف إلى السلة +</button></div></article>`).join(""):`<p class="empty-state">لا توجد منتجات منشورة حالياً. ستظهر هنا المنتجات التي تعتمدها إدارة المتجر.</p>`;
}
function saveCart(){localStorage.setItem("mk-cart",JSON.stringify(cart));renderCart()}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const found=cart.find(x=>x.id===id);found?found.qty++:cart.push({...p,qty:1});saveCart();toast("أضيف المنتج إلى سلتك")}
function renderCart(){
 document.getElementById("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);
 document.getElementById("cartTotal").textContent=mad(cart.reduce((n,x)=>n+x.price*x.qty,0));
 document.getElementById("cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-line"><div><b>${x.name}</b><br><small>${x.qty} × ${mad(x.price)}</small></div><div><b>${mad(x.qty*x.price)}</b><br><button data-remove="${x.id}">حذف</button></div></div>`).join(""):`<p class="empty-cart">سلتك فارغة حالياً.</p>`;
}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("overlay").classList.add("show")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("overlay").classList.remove("show")}
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add]");if(add)addToCart(add.dataset.add);
 const rem=e.target.closest("[data-remove]");if(rem){cart=cart.filter(x=>x.id!==rem.dataset.remove);saveCart()}
 const cat=e.target.closest("[data-category]");if(cat){activeCategory=cat.dataset.category;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeCategory));document.getElementById("products").scrollIntoView()}
 const filter=e.target.closest("[data-filter]");if(filter){activeCategory=filter.dataset.filter;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===filter));renderProducts()}
});
document.getElementById("openCart").addEventListener("click",openCart);
document.getElementById("closeCart").addEventListener("click",closeCart);
document.getElementById("overlay").addEventListener("click",closeCart);
document.getElementById("showAll").addEventListener("click",()=>{activeCategory="all";document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter==="all"));renderProducts()});
document.getElementById("sortSelect").addEventListener("change",renderProducts);
document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();searchTerm=document.getElementById("searchInput").value.trim().toLowerCase();renderProducts();document.getElementById("products").scrollIntoView()});
document.getElementById("searchInput").addEventListener("input",e=>{searchTerm=e.target.value.trim().toLowerCase();renderProducts()});
document.getElementById("checkoutButton").addEventListener("click",()=>{if(!cart.length){toast("السلة فارغة");return}closeCart();document.getElementById("checkoutDialog").showModal()});
document.getElementById("closeCheckout").addEventListener("click",()=>document.getElementById("checkoutDialog").close());
document.getElementById("checkoutForm").addEventListener("submit",e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());
 const order={reference:"MK-"+Date.now().toString().slice(-8),createdAt:new Date().toISOString(),customer:data,items:cart,total:cart.reduce((n,x)=>n+x.price*x.qty,0),payment:"الدفع عند الاستلام",status:"طلب تجريبي غير مرسل"};
 const orders=JSON.parse(localStorage.getItem("mk-demo-orders")||"[]");orders.push(order);localStorage.setItem("mk-demo-orders",JSON.stringify(orders));cart=[];saveCart();e.target.reset();document.getElementById("checkoutDialog").close();toast("تم حفظ الطلب التجريبي على هذا الجهاز فقط");
});
document.getElementById("year").textContent=new Date().getFullYear();
renderProducts();renderCart();
