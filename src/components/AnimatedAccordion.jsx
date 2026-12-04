import React from 'react';
import { Accordion } from '@heroui/react';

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
          <Accordion.Panel>
            <Accordion.Body>{item.content}</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
