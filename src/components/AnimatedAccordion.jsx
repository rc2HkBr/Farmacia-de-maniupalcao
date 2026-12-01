import React from 'react';
import { Accordion } from '@heroui/react';
import { DisclosurePanel } from '@animate-ui/react/primitives/react-aria/disclosure';

/**
 * Painel de acordeão animado com @animate-ui/react (Motion + React Aria DisclosureStateContext),
 * compatível com o Accordion do HeroUI v3 e com prefers-reduced-motion.
 */
export function AnimatedAccordionPanel({ children, className = '', ...props }) {
  return (
    <DisclosurePanel className={className} {...props}>
      {children}
    </DisclosurePanel>
  );
}

/**
 * Acordeão editorial clothStore combinando HeroUI v3 (<Accordion>)
 * com animação de abertura/fechamento de @animate-ui/react + motion.
 */
export function AnimatedAccordion({
  items = [],
  defaultExpandedKeys,
  allowsMultipleExpanded = false,
  variant = 'surface',
  className = 'rounded-sm border border-[var(--border-subtle)]',
  triggerClassName = 'display-heading text-base font-semibold uppercase',
}) {
  return (
    <Accordion
      variant={variant}
      defaultExpandedKeys={defaultExpandedKeys}
      allowsMultipleExpanded={allowsMultipleExpanded}
      className={className}
    >
      {items.map((item) => (
        <Accordion.Item key={item.id} id={item.id}>
          <Accordion.Heading>
            <Accordion.Trigger className={triggerClassName}>
              <span>{item.title}</span>
              <Accordion.Indicator />
            </Accordion.Trigger>
          </Accordion.Heading>
          <AnimatedAccordionPanel>
            <Accordion.Body>{item.content}</Accordion.Body>
          </AnimatedAccordionPanel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
