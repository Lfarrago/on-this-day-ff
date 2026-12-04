/* Website adapter: gives the game the same sign-in and shared-database interface
   it uses inside Claude, backed by Firebase Auth (Google) and Cloud Firestore. */
(function(){
  if(!window.FIREBASE_CONFIG||!window.firebase)return;
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth=firebase.auth(),fs=firebase.firestore();
  let done;const ready=new Promise(r=>done=r);
  auth.onAuthStateChanged(async u=>{
    if(u){try{await fs.doc('profiles/'+u.uid).set({name:u.displayName||(u.email||'Player').split('@')[0],at:Date.now()},{merge:true})}catch(e){}}
    done(u);
  });
  const names={};
  const user={
    id:async()=>auth.currentUser?auth.currentUser.uid:null,
    me:async()=>{const u=auth.currentUser;return{id:u?u.uid:null,name:u?u.displayName||'':'',email:null,isOwner:false,canEdit:false}},
    isOwner:async()=>false,canEdit:async()=>false,can:async n=>n==='data.write'?!!auth.currentUser:null,
    profiles:async ids=>{
      ids=[...new Set([].concat(ids))];const out={},me=auth.currentUser&&auth.currentUser.uid;
      await Promise.all(ids.map(async id=>{
        if(!(id in names)){try{const s=await fs.doc('profiles/'+id).get();names[id]=s.exists?(s.data().name||''):''}catch(e){names[id]=''}}
        out[id]={id,name:names[id]||'',isMe:id===me,guest:false,email:null,roles:null};
      }));
      return out;
    },
    search:async()=>[]
  };
  window.SITE_AUTH={
    ready,
    signIn(){const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
      auth.signInWithPopup(p).then(()=>location.reload()).catch(e=>{
        if(e&&(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'))auth.signInWithRedirect(p);
        else if(e&&e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')alert('Sign-in failed: '+(e.message||e.code));
      })},
    signOut(){auth.signOut().then(()=>{try{localStorage.removeItem('hff-cur')}catch(e){}location.reload()})}
  };
  window.claude={use:async n=>{const u=await ready;if(!u)return null;return n==='db'?fs:n==='user'?user:null}};
})();
