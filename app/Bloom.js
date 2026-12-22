// Import in Scriptable as Bloom. Run once in the app to pair.
const id = 'bloom.widget.v1';
if (!config.runsInWidget) {
  const dialog = new Alert();
  dialog.title = 'Pair Bloom';
  dialog.message = 'Paste private setup text from Bloom Settings. Cancel to keep the current key.';
  dialog.addSecureTextField('Setup text');
  dialog.addAction('Pair');
  dialog.addCancelAction('Cancel');
  if ((await dialog.presentAlert()) === 0) {
    const raw = dialog.textFieldValue(0);
    const info = JSON.parse(raw);
    if (
      !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(info.url) ||
      !info.home.startsWith('https://') ||
      !info.token ||
      !info.key
    )
      throw Error('Check setup text');
    Keychain.set(id, raw);
  }
}
const widget = new ListWidget();
widget.backgroundColor = new Color('#fff2f4');
function label(text, size, bold = false) {
  const line = widget.addText(text);
  line.textColor = new Color('#73384c');
  line.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  line.lineLimit = 1;
  widget.addSpacer(5);
}
try {
  const info = JSON.parse(Keychain.get(id));
  widget.url = info.home;
  const req = new Request(info.url.replace(/\/$/, '') + '/rest/v1/rpc/widget_today');
  req.method = 'POST';
  req.headers = { apikey: info.key, 'Content-Type': 'application/json' };
  req.body = JSON.stringify({ token: info.token });
  const d = await req.loadJSON();
  if (!d?.date) throw Error();
  label('Bloom   ·   ' + d.date, 16, true);
  label(d.water + ' / ' + d.goal + ' L     ·     ' + d.done + '/' + d.total + ' done', 15, true);
  for (const text of d.upcoming) label(text, 13);
  if (!d.upcoming.length) label('No upcoming deadlines', 13);
} catch {
  label('Open Bloom Settings to check widget setup or connection.', 13);
}
widget.refreshAfterDate = new Date(Date.now() + 15 * 60000);
Script.setWidget(widget);
if (!config.runsInWidget) await widget.presentMedium();
Script.complete();
