import type {
  ButtonHTMLAttributes,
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
