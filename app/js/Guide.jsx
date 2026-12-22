import React from 'react';
import { items } from './widgets.jsx';
const syncGuide = () => {
  const li = (l) => (
      <>
        <ol style={{ paddingLeft: '22px', display: 'grid', gap: '10px', margin: '10px 0 24px' }}>
          {items(
            l.map((x) => (
              <>
                <li>{x}</li>
              </>
            )),
          )}
        </ol>
      </>
    ),
    c = (x) => (
      <>
        <code
          style={{
            background: 'color-mix(in srgb,var(--p1) 26%,transparent)',
            padding: '1px 6px',
            borderRadius: '5px',
          }}
        >
          {x}
        </code>
      </>
    );
  return (
    <>
      <h2 style={{ marginBottom: '8px' }}>Sync steps from your iPhone</h2>
      <p className="soft" style={{ marginBottom: '20px' }}>
        Websites can't open Apple Health, so a Shortcut on your phone saves your numbers to iCloud Drive and
        Bloom reads them.
      </p>
      <h3>1. Make the Shortcut, once</h3>
      {li([
        <>
          Open <b>Shortcuts</b>, tap <b>+</b> and name it Bloom Sync.
        </>,
        <>
          Add <b>Find Health Samples</b>. Set the type to <b>Steps</b>, add the filter{' '}
          <b>Start Date is in the last 7 days</b>, and set <b>Group By</b> to <b>Day</b>.
        </>,
        <>
          Add <b>Repeat with Each</b>. Inside it, add a <b>Text</b> action and write {c('steps')}, a space,
          the <b>Repeat Item</b>, {c('=')}, and <b>Repeat Item</b> again. Tap the first one and choose{' '}
          <b>Start Date</b>. Tap the second and choose <b>Value</b>.
        </>,
        <>
          Do steps 2 and 3 again for <b>Active Energy</b>, writing {c('move')}, and for{' '}
          <b>Walking + Running Distance</b>, writing {c('km')}.
        </>,
        <>
          At the end, add one more <b>Text</b> with the three <b>Repeat Results</b>, each on its own line.
        </>,
        <>
          Add <b>Save File</b>. Turn off <b>Ask Where to Save</b>, choose the <b>Shortcuts</b> folder in
          iCloud Drive, name it {c('bloom-health.txt')}, and turn on <b>Overwrite If File Exists</b>.
        </>,
        `Run it once and allow Health access.`,
      ])}
      <p style={{ marginBottom: '24px' }}>
        The file should have lines like this:
        <br />
        {c('steps 4 Jan 2027 = 8214')}
        <br />
        {c('move 4 Jan 2027 = 312')}
        <br />
        {c('km 4 Jan 2027 = 5.6')}
      </p>
      <h3>2. Make it run by itself</h3>
      {li([
        <>
          In Shortcuts, open <b>Automation</b>, tap <b>+</b> and choose <b>App</b>.
        </>,
        <>
          Pick an app you open every evening, choose <b>Is Opened</b> and <b>Run Immediately</b>, then select
          Bloom Sync.
        </>,
      ])}
      <p className="soft" style={{ marginBottom: '24px' }}>
        A set time also works, but only while your phone is unlocked, because Health is locked with it.
      </p>
      <h3>3. Connect Bloom</h3>
      {li([
        <>
          <b>Laptop:</b> in Chrome, open Health, choose <b>Connect my steps file</b>, then iCloud Drive,
          Shortcuts, bloom-health.txt. Chrome may ask to allow it again on later visits.
        </>,
        <>
          <b>Phone:</b> if you are logged in on both, your laptop's numbers appear by themselves. You can also
          tap <b>Sync now</b> and pick the same file from iCloud Drive.
        </>,
        `Set your Move goal to match the one in the Fitness app.`,
      ])}
    </>
  );
};

export { syncGuide };
