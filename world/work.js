/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · WORK & CONTACT
 * ==============================================================================
 * The short way out of the game: real projects and how to reach Mitra.
 * Native <dialog>, so focus trap, Escape and focus return come for free.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

/** A link; web pages open in a new tab so the visitor keeps their place in town. */
function createLink({ label, href }, className) {
  const a = document.createElement('a');
  a.className = className;
  a.href = href;
  a.textContent = label;
  if (href.startsWith('http')) {
    a.target = '_blank';
    a.rel = 'noopener';
    const note = document.createElement('span');
    note.className = 'sr-only';
    note.textContent = ' (opens in a new tab)';
    a.appendChild(note);
  }
  return a;
}

function createProject({ title, text, tools, link }) {
  const li = document.createElement('li');
  const h = document.createElement('h3');
  h.appendChild(createLink({ label: title, href: link }, 'work-title'));
  const p = document.createElement('p');
  p.textContent = text;
  const small = document.createElement('small');
  small.textContent = tools;
  li.append(h, p, small);
  return li;
}

/**
 * @param {{ intro: string, projects: object[], more: object, contactTitle: string, contact: object[] }} work from data/mind.js
 */
export function mountWork(work) {
  const dialog = document.getElementById('work-dialog');
  const button = document.getElementById('work-btn');
  const body = document.getElementById('work-body');
  if (!dialog || !button || !body) return;

  const intro = document.createElement('p');
  intro.className = 'paper-text';
  intro.textContent = work.intro;

  const projects = document.createElement('ul');
  projects.className = 'work-list';
  projects.append(...work.projects.map(createProject));

  const contactTitle = document.createElement('h3');
  contactTitle.className = 'work-contact-title';
  contactTitle.textContent = work.contactTitle;

  const contact = document.createElement('ul');
  contact.className = 'work-contact';
  contact.append(
    ...work.contact.map((item, i) => {
      const li = document.createElement('li');
      li.appendChild(createLink(item, i === 0 ? 'sticker-btn is-primary' : 'sticker-btn'));
      return li;
    })
  );

  body.replaceChildren(intro, projects, createLink(work.more, 'link-btn work-more'), contactTitle, contact);
  button.addEventListener('click', () => dialog.showModal());
}
