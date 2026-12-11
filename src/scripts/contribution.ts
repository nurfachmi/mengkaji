const form = document.querySelector<HTMLFormElement>('[data-generator]');

if (form) {
  const nameInput = form.querySelector<HTMLInputElement>('#gen-name');
  const slugInput = form.querySelector<HTMLInputElement>('#gen-slug');
  const themeSelect = form.querySelector<HTMLSelectElement>('#gen-theme');
  const titleInput = form.querySelector<HTMLInputElement>('#gen-title');
  const youtubeInput = form.querySelector<HTMLInputElement>('#gen-youtube');
  const dateInput = form.querySelector<HTMLInputElement>('#gen-date');
  const durationInput = form.querySelector<HTMLInputElement>('#gen-duration');
  const descInput = form.querySelector<HTMLTextAreaElement>('#gen-desc');
  const tagsInput = form.querySelector<HTMLInputElement>('#gen-tags');
  const preview = form.querySelector<HTMLElement>('[data-generator-preview]');
  const output = form.querySelector<HTMLElement>('[data-generator-output]');
  const copyButton = form.querySelector<HTMLButtonElement>('[data-copy-yaml]');
  const githubLink = form.querySelector<HTMLAnchorElement>('[data-open-github]');
  const repoUrl = form.dataset.repoUrl ?? '';

  let slugTouched = false;

  const slugify = (value: string): string =>
    value
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

  const yamlString = (value: string): string => JSON.stringify(value);

  const normalizeFileSlug = (value: string): string => {
    const base = value.replace(/\.ya?ml$/i, '').trim();
    return slugify(base) || 'penceramah-baru';
  };

  nameInput?.addEventListener('input', () => {
    if (!slugTouched && slugInput) {
      slugInput.value = slugify(nameInput.value);
    }
  });

  slugInput?.addEventListener('input', () => {
    slugTouched = slugInput.value.trim().length > 0;
  });

  const buildYaml = (): { yaml: string; fileName: string } | null => {
    if (
      !nameInput ||
      !themeSelect ||
      !titleInput ||
      !youtubeInput ||
      !slugInput
    ) {
      return null;
    }

    const name = nameInput.value.trim();
    const theme = themeSelect.value;
    const title = titleInput.value.trim();
    const youtube = youtubeInput.value.trim();
    if (!name || !theme || !title || !youtube) return null;

    const fileName = `${normalizeFileSlug(slugInput.value || name)}.yaml`;
    const isUncategorized = theme === '__uncategorized';
    const videoIndent = isUncategorized ? '  - ' : '    - ';
    const fieldIndent = isUncategorized ? '    ' : '      ';

    const lines: string[] = [
      `# File: ${fileName}`,
      '# Dibuat dengan generator Mengkaji. Periksa kembali sebelum mengirim PR.',
      '',
      `name: ${yamlString(name)}`,
      '',
    ];

    if (isUncategorized) {
      lines.push('uncategorized:');
    } else {
      lines.push('themes:', `  ${theme}:`);
    }

    lines.push(
      `${videoIndent}title: ${yamlString(title)}`,
      `${fieldIndent}youtube: ${youtube}`,
    );

    if (dateInput?.value) {
      lines.push(`${fieldIndent}date: ${yamlString(dateInput.value)}`);
    }
    if (durationInput?.value.trim()) {
      lines.push(
        `${fieldIndent}duration: ${yamlString(durationInput.value.trim())}`,
      );
    }
    if (descInput?.value.trim()) {
      lines.push(
        `${fieldIndent}description: ${yamlString(descInput.value.trim())}`,
      );
    }

    const tags = (tagsInput?.value ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tags.length > 0) {
      lines.push(`${fieldIndent}tags: [${tags.map(yamlString).join(', ')}]`);
    }

    lines.push('');
    return { yaml: lines.join('\n'), fileName };
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = buildYaml();
    if (!result || !preview || !output) return;

    if (slugInput && !slugInput.value.trim()) {
      slugInput.value = result.fileName.replace(/\.yaml$/, '');
    }

    output.textContent = result.yaml;
    preview.hidden = false;

    if (copyButton) copyButton.disabled = false;

    if (githubLink) {
      githubLink.href = `${repoUrl}/new/main?filename=${encodeURIComponent(
        `content/speakers/${result.fileName}`,
      )}`;
      githubLink.hidden = false;
    }

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    preview.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  });

  copyButton?.addEventListener('click', async () => {
    if (!output?.textContent) return;

    try {
      await navigator.clipboard.writeText(output.textContent);
      const previous = copyButton.textContent;
      copyButton.textContent = 'Tersalin!';
      window.setTimeout(() => {
        if (copyButton) copyButton.textContent = previous;
      }, 1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      copyButton.textContent = 'Tekan Ctrl/Cmd + C';
    }
  });
}
