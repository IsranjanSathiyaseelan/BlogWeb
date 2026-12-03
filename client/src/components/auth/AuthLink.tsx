import { Link, useLocation, type LinkProps } from "react-router-dom";
import type { AuthMode } from "../../types/auth";

type AuthLinkProps = Omit<LinkProps, "to" | "state"> & {
  mode: AuthMode;
  styled?: boolean;
};

export default function AuthLink({ mode, styled, className, ...props }: AuthLinkProps) {
  const background = useLocation();
  const classes = [className, styled && `auth-action auth-action--${mode}`].filter(Boolean).join(" ");

  return (
    <Link
      {...props}
      to={`/${mode}`}
      state={{ authBackground: background }}
      className={classes}
      aria-haspopup="dialog"
    />
  );
}
