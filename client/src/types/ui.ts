import type {
  ButtonHTMLAttributes,
  CSSProperties,
  FormEvent,
  ReactNode,
} from "react";

export interface NavItem {
  label: string;
  to: string;
}

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
}

export interface ModalProps {
  label: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export interface SignInProps {
  onClose: () => void;
}

export interface SignUpProps {
  onClose: () => void;
}

export interface BlogCardProps {
  title: string;
  description: string;
  imageUrl?: string;
  link: string;
  category?: string;
  publishedAt: string;
  readMinutes: number;
  layout?: "vertical" | "horizontal";
  postId?: number | string;
  isDummy?: boolean;
}

export type SignFormEvent = FormEvent<HTMLFormElement>;

export type DrawerAnimationStyle = CSSProperties;
