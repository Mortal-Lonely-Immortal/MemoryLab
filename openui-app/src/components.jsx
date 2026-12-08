import React from 'react';
import { Button, Card, Input, TextArea } from '@openuidev/react-ui';

export function PageHead({ kicker, title, sub, children }) {
  return (
    <div className="ml-page-head">
      <div>
        <p className="ml-kicker">{kicker}</p>
        <h1>{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
      {children ? <div className="ml-actions">{children}</div> : null}
    </div>
  );
}

export function Surface({ className = '', children, ...rest }) {
  return <Card className={`ml-card ${className}`} {...rest}>{children}</Card>;
}

export function Pad({ className = '', children, ...rest }) {
  return <div className={`ml-card-pad ${className}`} {...rest}>{children}</div>;
}

export function Btn({ primary = false, className = '', children, ...rest }) {
  return (
    <Button
      {...rest}
      className={`${primary ? 'ml-btn-primary' : ''} ml-btn ${className}`}
    >
      {children}
    </Button>
  );
}

export function Field({ label, children }) {
  return (
    <label className="ml-field">
      <span className="ml-label">{label}</span>
      {children}
    </label>
  );
}

export function TextInput(props) {
  return <Input className="ml-input" {...props} />;
}

export function TextAreaInput(props) {
  return <TextArea className="ml-textarea" {...props} />;
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return <div className="ml-error" role="alert">{children}</div>;
}

export function Empty({ title, text }) {
  return (
    <div className="ml-empty">
      <b>{title}</b>
      {text ? <p>{text}</p> : null}
    </div>
  );
}

export function Loading({ text = '加载中' }) {
  return (
    <div className="ml-empty">
      <span className="ml-spinner" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}

export function Stat({ value, label, detail }) {
  return (
    <div className="ml-stat">
      <div className="n">{value}</div>
      <div className="l">{label}</div>
      {detail ? <div className="d">{detail}</div> : null}
    </div>
  );
}
