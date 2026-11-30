(() => {
  const url = window.MAKKA_SUPABASE_URL;
  const key = window.MAKKA_SUPABASE_ANON_KEY;
  const configured = Boolean(url && key && !url.includes('YOUR-PROJECT') && !key.includes('YOUR_SUPABASE'));
  const warning = document.getElementById('setupWarning');
  const message = document.getElementById('portalMessage');
  const authCard = document.getElementById('authCard');
  const dashboard = document.getElementById('supplierDashboard');
  let client = null, supplier = null;
  const showMessage = (txt, bad=false) => { message.hidden=false; message.textContent=txt; message.className='portal-message'+(bad?' error':''); };
  const categoryNames = {fashion:'الأزياء الإسلامية',perfume:'العطور',bakhoor:'البخور والعود',watches:'الساعات',accessories:'إكسسوارات النساء'};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function switchTab(tab){
    document.querySelectorAll('.portal-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    document.getElementById('loginForm').hidden=tab!=='login';
    document.getElementById('registerForm').hidden=tab!=='register'; message.hidden=true;
  }
  document.querySelectorAll('.portal-tab').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
  if (!configured || !window.supabase) {
    warning.hidden=false;
    document.querySelectorAll('#loginForm button,#registerForm button').forEach(b=>b.disabled=true);
    warning.textContent='فضاء الموردين في وضع المعاينة. لإتاحة الحسابات الحقيقية، أضف بيانات مشروع Supabase إلى supabase/config.js ثم نفّذ ملف supabase/schema.sql. لم يتم حفظ أي كلمة مرور أو بيانات حساب محلياً.';
    return;
  }
  warning.hidden=true;
  client = window.supabase.createClient(url,key);
  async function loadDashboard(user){
    const {data,error}=await client.from('supplier_profiles').select('*').eq('user_id',user.id).maybeSingle();
    if(error){showMessage('تعذر تحميل بيانات المورد: '+error.message,true);return;}
    if(!data){showMessage('لم يُعثر على ملف مورد مرتبط بهذا الحساب. يرجى التواصل مع الإدارة.',true);return;}
    supplier=data; authCard.hidden=true; dashboard.hidden=false;
    document.getElementById('supplierName').textContent=data.business_name;
    const statusLabels={pending:'قيد التحقق',verified:'حساب معتمد',rejected:'طلب غير مقبول',suspended:'الحساب موقوف'};
    document.getElementById('supplierStatus').textContent=statusLabels[data.verification_status]||'قيد المراجعة';
    document.getElementById('statStatus').textContent=statusLabels[data.verification_status]||'قيد المراجعة';
    const {data:products,error:pe}=await client.from('products').select('id,name,price_mad,stock_quantity,moderation_status,moderation_note').eq('supplier_id',data.id).order('created_at',{ascending:false});
    if(pe){document.getElementById('supplierProducts').innerHTML='<p class="empty-state">تعذر تحميل المنتجات حالياً.</p>';return;}
    document.getElementById('statProducts').textContent=products.length;
    document.getElementById('supplierProducts').innerHTML=products.length?products.map(p=>`<article class="supplier-product"><div><b>${esc(p.name)}</b><small>${Number(p.price_mad).toFixed(2)} د.م. · المخزون: ${p.stock_quantity}</small></div><span class="product-state">${esc(({pending_review:'قيد المراجعة',approved:'معتمد',changes_requested:'يتطلب تعديلاً',rejected:'مرفوض',suspended:'موقوف',draft:'مسودة'})[p.moderation_status]||p.moderation_status)}</span>${p.moderation_note?`<p>${esc(p.moderation_note)}</p>`:''}</article>`).join(''):'<p class="empty-state">لم تضف أي منتج بعد.</p>';
    document.getElementById('showProductForm').disabled=data.verification_status!=='verified';
    if(data.verification_status!=='verified') document.getElementById('showProductForm').title='يمكن إضافة المنتجات بعد اعتماد حساب المورد';
  }
  async function submitSavedApplication(){
    const raw=localStorage.getItem('mk-pending-supplier-application'); if(!raw)return;
    let d; try{d=JSON.parse(raw)}catch{localStorage.removeItem('mk-pending-supplier-application');return;}
    const {error}=await client.rpc('submit_supplier_application',{p_business_name:d.business_name,p_contact_name:d.contact_name,p_phone:d.phone,p_city:d.city,p_category:d.category,p_source_description:d.source_description});
    if(!error){localStorage.removeItem('mk-pending-supplier-application');showMessage('تم تأكيد حسابك وإرسال طلب المورد للمراجعة.');}
    else if(!String(error.message).includes('already exists')) showMessage('تم تسجيل الدخول، لكن تعذر إكمال طلب المورد: '+error.message,true);
  }
  async function checkSession(){const {data}=await client.auth.getSession();if(data.session){await submitSavedApplication();await loadDashboard(data.session.user);}}
  document.getElementById('registerForm').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.currentTarget;const d=Object.fromEntries(new FormData(f).entries());
    if(!f.elements.rules.checked)return;
    localStorage.setItem('mk-pending-supplier-application',JSON.stringify({business_name:d.business_name,contact_name:d.contact_name,phone:d.phone,city:d.city,category:d.category,source_description:d.source_description}));
    const {data,error}=await client.auth.signUp({email:d.email,password:d.password,options:{data:{full_name:d.contact_name}}});
    if(error){localStorage.removeItem('mk-pending-supplier-application');showMessage(error.message,true);return;}
    if(!data.user){showMessage('تعذر إنشاء الحساب. حاول مرة أخرى.',true);return;}
    if(!data.session){showMessage('تم إنشاء حساب الدخول. افتح رسالة التحقق في بريدك الإلكتروني، ثم سجّل الدخول لإرسال طلب المورد.');return;}
    await submitSavedApplication(); await loadDashboard(data.user); f.reset();
  });
  document.getElementById('loginForm').addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());const {data,error}=await client.auth.signInWithPassword({email:d.email,password:d.password});if(error){showMessage('تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.',true);return;}await submitSavedApplication();await loadDashboard(data.user);});
  document.getElementById('logoutButton').addEventListener('click',async()=>{await client.auth.signOut();dashboard.hidden=true;authCard.hidden=false;switchTab('login');});
  document.getElementById('showProductForm').addEventListener('click',()=>{const f=document.getElementById('productForm');f.hidden=!f.hidden;});
  document.getElementById('productForm').addEventListener('submit',async e=>{e.preventDefault();if(!supplier||supplier.verification_status!=='verified'){showMessage('حسابك لم يعتمد بعد.',true);return;}const d=Object.fromEntries(new FormData(e.currentTarget).entries());const {error}=await client.from('products').insert({supplier_id:supplier.id,name:d.name,category:d.category,description:d.description,price_mad:Number(d.price_mad),stock_quantity:Number(d.stock_quantity),image_urls:[d.image_url],moderation_status:'pending_review',is_active:false});if(error){showMessage('تعذر إرسال المنتج: '+error.message,true);return;}showMessage('تم إرسال المنتج إلى الإدارة للمراجعة ولن يظهر في المتجر قبل الموافقة.');e.currentTarget.reset();await loadDashboard((await client.auth.getUser()).data.user);});
  checkSession();
})();
