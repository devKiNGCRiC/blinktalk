// Unsent text per conversation, so switching chats never loses what you typed.
// Kept in memory only: drafts are cleared when the page reloads.

const drafts = new Map();

export function getDraft(key) {
    return key == null ? '' : drafts.get(key) || '';
}

export function setDraft(key, text) {
    if (key == null) return;
    if (text) drafts.set(key, text);
    else drafts.delete(key);
}

export function clearDrafts() {
    drafts.clear();
}
