import {createDemo} from './admin-demo.mjs';

const countLabel = count => {
  const mod=count%10,last=count%100;
  return count+' '+(mod===1&&last!==11?'отзыв':mod>=2&&mod<=4&&(last<12||last>14)?'отзыва':'отзывов');
};

export function publicReviewView(pub,now=Date.now()) {
  const demo=!(pub.reviews?.length);
  const source=demo ? createDemo(pub,now).reviews.filter(r=>r.visible) : pub.reviews;
  const reviews=source.slice().sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.created-a.created).map(r=>({
    ...r,initial:r.name.charAt(0),stars:'★'.repeat(r.rating)+'☆'.repeat(5-r.rating),ratingLabel:`Оценка ${r.rating} из 5`,
    date:new Date(r.created).toLocaleDateString('ru-RU',{timeZone:pub.settings.timezone,day:'numeric',month:'long'}),
    role:demo?'Демо-отзыв':'Отзыв гостя',photo:r.photo?'/buhgerz-demo/'+r.photo.replace(/^\//,''):'',
    photoLabel:demo?'Демо-фото к отзыву '+r.name:'Фото к отзыву '+r.name,
    replyAuthor:demo?'Владелец BUHGERZ':'Команда BUHGERZ',
    discussion:demo?(r.discussion||[]).map(x=>({...x,className:x.owner?'review-discussion-entry is-owner':'review-discussion-entry'})):[],
    discussionLabel:demo&&r.discussion?.length?'Обсуждение · '+r.discussion.length+(r.discussion.length===1?' ответ':' ответа'):''
  }));
  const average=reviews.length?reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length:0;
  return {demo,reviews,count:reviews.length,countLabel:countLabel(reviews.length),average:average.toFixed(1).replace('.',','),
    stars:'★'.repeat(Math.round(average))+'☆'.repeat(5-Math.round(average))};
}
