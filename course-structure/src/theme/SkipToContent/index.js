import React, {useCallback} from 'react';
import {SkipToContentFallbackId} from '@docusaurus/theme-common';
import {translate} from '@docusaurus/Translate';

const label = translate({
  id: 'theme.common.skipToMainContent',
  message: 'Skip to main content',
  description:
    'The skip to content label used for accessibility, allowing to rapidly navigate to main content with keyboard tab/enter navigation',
});

function getSkipTarget() {
  return (
    document.querySelector('main:first-of-type') ??
    document.getElementById(SkipToContentFallbackId)
  );
}

/**
 * Custom skip link: keep tabindex="-1" after focusing so keyboard/SR focus
 * does not bounce back to <body> (upstream removes tabindex immediately).
 */
export default function SkipToContent() {
  const onClick = useCallback((event) => {
    event.preventDefault();
    const target = getSkipTarget();
    if (!target) {
      return;
    }
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: false});
    target.scrollIntoView({block: 'start'});
  }, []);

  return (
    <div role="region" aria-label={label}>
      <a
        className="cal-skip-to-content"
        href={`#${SkipToContentFallbackId}`}
        onClick={onClick}
      >
        {label}
      </a>
    </div>
  );
}
