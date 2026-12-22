import { Cloud as SharingCloud } from '../cloud.js';
import { Shared } from './Sharing.jsx';
import React from 'react';
import { S, Photos, D } from '../store.js';
import { check, ib, items, headBar, btn } from '../widgets.jsx';
import { pageName } from './navigation.jsx';
import { icon } from '../illustrations.jsx';
function BucketPage() {
  const yr = S.profile.start.slice(0, 4),
    row = (b) => (
      <div className="item">
        {check(b.done, b.title, 'bucket', b.id)}
        {b.photo && Photos.url[b.photo] ? <img className="thumb" src={Photos.url[b.photo]} alt="" /> : ''}
        <div className="grow t">
          <span>{b.title}</span>
          <span className="s">
            {[b.done ? 'Done ' + D.fmt(b.done) : '', b.note].filter(Boolean).join(' · ')}
          </span>
        </div>
        {ib('edit', 'Edit ' + b.title, 'editBucket', b.id)}
      </div>
    );
  const sec = (title, l, none) => (
    <section className="card">
      <h2>{title}</h2>
      {l.length ? <div className="list">{items(l.map(row))}</div> : <p className="soft">{none}</p>}
    </section>
  );
  return (
    <>
      {headBar(
        pageName('bucket'),
        'Things to live, not only achieve.',
        btn(
          <>
            {icon('plus')}
            {'Add a dream'}
          </>,
          'editBucket',
        ),
      )}
      {!SharingCloud.hosted && <Shared key={SharingCloud.session()?.user.id || 'local'} />}
      <div className="half">
        {sec(
          'In ' + yr,
          S.bucket.filter((b) => b.when !== 'someday' && !b.done),
          'Nothing waiting for this year.',
        )}
        {sec(
          'Someday',
          S.bucket.filter((b) => b.when === 'someday' && !b.done),
          'A place for dreams without a date.',
        )}
      </div>
      <div className="mt">
        {sec(
          'Lived',
          S.bucket.filter((b) => b.done),
          'The first one you tick lands here.',
        )}
      </div>
    </>
  );
}

export { BucketPage };
