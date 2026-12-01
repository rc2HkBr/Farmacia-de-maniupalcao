import React from 'react';
import { AnimateView } from 'motion/react-animate-view';
import { blur, ease, useShouldReduceMotion } from '@animate-ui/react/utils/motion';

// Um único sistema de transição para a vitrine inteira (celular e desktop):
// a página nova entra deslizando de leve e com fade; a antiga sai no mesmo ritmo.
// Ida avança da direita para a esquerda; "voltar" faz o caminho inverso.
const GLIDE = 24; // distância em px — curta, para parecer leve no celular
const EASE_OUT = [0.22, 1, 0.36, 1];
const EASE_IN_OUT = [0.65, 0, 0.35, 1];
const DURATION_IN = 0.32;
const DURATION_OUT = 0.2;

const CLIP =
  ':root[data-page-transition]::view-transition-old(root){display:none}:root[data-page-transition]::view-transition-new(root){animation:none}' +
  '::view-transition-image-pair(*.page-transition){overflow:clip}' +
  '::view-transition-group(*.page-transition-shared){z-index:1;overflow:clip}' +
  '::view-transition-old(*.page-transition-shared),::view-transition-new(*.page-transition-shared){height:100%;object-fit:cover}';

const SHARE = { duration: 0.45, ease: ease.resize };
const radii = new Map();
let marks = 0;

function markRoot() {
  const root = document.documentElement;
  const mark = ++marks;
  root.setAttribute('data-page-transition', '');
  const transition = document.activeViewTransition;
  const done = transition
    ? transition.finished
    : new Promise((resolve) => requestAnimationFrame(resolve)).then(() =>
        Promise.all(
          root
            .getAnimations({ subtree: true })
            .filter((animation) =>
              animation.effect?.pseudoElement?.startsWith('::view-transition')
            )
            .map((animation) => animation.finished)
        )
      );
  void done
    .catch(() => {})
    .finally(() => {
      if (mark === marks) root.removeAttribute('data-page-transition');
    });
}

function morphRadius(name, from, to) {
  if (!from || from === to) return;
  const animation = document.documentElement.animate(
    { borderRadius: [from, to] },
    {
      pseudoElement: `::view-transition-group(${name})`,
      duration: SHARE.duration * 1000,
      easing: `cubic-bezier(${SHARE.ease.join(',')})`,
      fill: 'both',
    }
  );
  const transition = document.activeViewTransition;
  transition?.finished.finally(() => animation.cancel());
}

const EFFECTS = {
  glide: (back) => ({
    enter: {
      opacity: [0, 1],
      transform: [`translate3d(${back ? -GLIDE : GLIDE}px,0,0)`, 'translate3d(0,0,0)'],
      transition: { duration: DURATION_IN, ease: EASE_OUT },
    },
    exit: {
      opacity: [1, 0],
      transform: ['translate3d(0,0,0)', `translate3d(${back ? GLIDE : -GLIDE}px,0,0)`],
      transition: { duration: DURATION_OUT, ease: EASE_IN_OUT },
    },
  }),
  fade: () => ({
    enter: {
      opacity: [0, 1],
      filter: [blur.panel, 'blur(0px)'],
      transition: { duration: DURATION_IN, ease: EASE_OUT },
    },
    exit: {
      opacity: [1, 0],
      filter: ['blur(0px)', blur.panel],
      transition: { duration: DURATION_OUT, ease: EASE_IN_OUT },
    },
  }),
};

function backgroundOf(element) {
  for (let node = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color)) return color;
  }
  return 'canvas';
}

function clipRadius(element) {
  const own = getComputedStyle(element).borderRadius;
  if (own !== '0px') return own;
  let parent = element.parentElement;
  while (parent && getComputedStyle(parent).overflow === 'visible') parent = parent.parentElement;
  if (!parent) return '0px';
  const style = getComputedStyle(parent);
  const outer = parent.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const top = parseFloat(style.borderTopWidth);
  const right = parseFloat(style.borderRightWidth);
  const bottom = parseFloat(style.borderBottomWidth);
  const left = parseFloat(style.borderLeftWidth);
  const touches = {
    top: rect.top - (outer.top + top) < 1,
    right: outer.right - right - rect.right < 1,
    bottom: outer.bottom - bottom - rect.bottom < 1,
    left: rect.left - (outer.left + left) < 1,
  };
  const corner = (radius, a, b, border) =>
    a && b ? `${Math.max(0, parseFloat(radius) - border)}px` : '0px';
  return [
    corner(style.borderTopLeftRadius, touches.top, touches.left, Math.max(top, left)),
    corner(style.borderTopRightRadius, touches.top, touches.right, Math.max(top, right)),
    corner(style.borderBottomRightRadius, touches.bottom, touches.right, Math.max(bottom, right)),
    corner(style.borderBottomLeftRadius, touches.bottom, touches.left, Math.max(bottom, left)),
  ].join(' ');
}

export function PageTransition({
  pageKey,
  ref,
  children,
  ...props
}) {
  const key = pageKey ?? (typeof window !== 'undefined' ? window.location.pathname : 'root');
  const reduce = useShouldReduceMotion();
  const localRef = React.useRef(null);
  React.useImperativeHandle(ref, () => localRef.current);
  const styleRef = React.useRef(null);
  const id = React.useId();
  const className = `page-transition-${id.replace(/[^a-z0-9]/gi, '')}`;

  const refreshStyle = () => {
    if (!localRef.current || !styleRef.current) return;
    styleRef.current.textContent =
      `::view-transition-image-pair(*.${className}){border-radius:${clipRadius(localRef.current)}}` +
      `::view-transition-old(*.${className}),::view-transition-new(*.${className}){background-color:${backgroundOf(localRef.current)}}`;
  };

  React.useLayoutEffect(refreshStyle);

  // Sempre o mesmo efeito: "voltar" inverte a direção; preferência de
  // movimento reduzido usa só fade.
  const animation = (types) => {
    markRoot();
    refreshStyle();
    const back = types.includes('nav-back');
    return reduce ? EFFECTS.fade() : EFFECTS.glide(back);
  };

  return (
    <AnimateView
      key={key}
      enter={(types) => animation(types).enter}
      exit={(types) => animation(types).exit}
    >
      <div
        ref={localRef}
        data-slot="page-transition"
        {...props}
        style={{
          viewTransitionClass: `page-transition ${className}`,
          ...props.style,
        }}
      >
        <style href="page-transition" precedence="default">
          {CLIP}
        </style>
        <style ref={styleRef} />
        {children}
      </div>
    </AnimateView>
  );
}

export function PageTransitionShared({ name, ref, ...props }) {
  const localRef = React.useRef(null);
  React.useImperativeHandle(ref, () => localRef.current);
  const fromRef = React.useRef(undefined);

  React.useLayoutEffect(() => {
    if (!localRef.current) return;
    fromRef.current = radii.get(name);
    radii.set(name, getComputedStyle(localRef.current).borderRadius);
  });

  return (
    <AnimateView
      name={name}
      transition={SHARE}
      onAnimationStart={(_, type) => {
        if (type === 'share' && localRef.current) {
          morphRadius(
            name,
            fromRef.current,
            getComputedStyle(localRef.current).borderRadius
          );
        }
      }}
    >
      <div
        ref={localRef}
        data-slot="page-transition-shared"
        {...props}
        style={{
          viewTransitionClass: 'page-transition-shared',
          ...props.style,
        }}
      />
    </AnimateView>
  );
}
