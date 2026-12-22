import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Car, Menu, X, LogOut, User, ChevronDown } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AuthButtons from "@/components/AuthButtons";
import HostOnboardingModal from "@/components/host-listing/HostOnboardingModal";
import { getLoginRoute, hasEmailAuth } from "@/config/authConfig";
import { cn } from "@/lib/utils";

const indicatorTransition = { type: "spring" as const, stiffness: 400, damping: 35, mass: 0.7 };

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsHost(user?.isHost ?? false);
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out successfully");
    navigate("/", { replace: true });
  };

  const handleHostAction = () => {
    if (!user) {
      navigate(getLoginRoute());
      return;
    }

    if (isHost) {
      navigate("/host/host-listing");
    } else {
      setHostModalOpen(true);
    }
  };

  const isRouteActive = (path: string) => location.pathname === path;

  const desktopNavClass =
    "relative py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors [transition-duration:160ms] ease-oxford whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm";
  const desktopActiveClass = "text-foreground";
  const mobileNavClass =
    "flex min-h-[44px] items-center text-sm font-medium text-muted-foreground px-3 rounded-control transition-colors [transition-duration:140ms] hover:bg-secondary hover:text-foreground";
  const mobileActiveClass = "text-primary bg-accent font-semibold";

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-[60px] md:h-16 max-w-[1280px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8"
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-control"
          >
            <div className="w-8 h-8 rounded-control bg-primary flex items-center justify-center shrink-0">
              <Car className="w-4 h-4 text-primary-foreground" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-foreground">
              Park <span className="text-primary">Mitra</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/search" className={desktopNavClass} activeClassName={desktopActiveClass}>
              Find Parking
              {isRouteActive("/search") && (
                <motion.span
                  layoutId="navbar-active-indicator"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-primary"
                  transition={indicatorTransition}
                />
              )}
            </NavLink>
            {user && (
              <>
                <button
                  type="button"
                  onClick={handleHostAction}
                  className={cn(
                    desktopNavClass,
                    isRouteActive("/host/host-listing") && desktopActiveClass,
                  )}
                >
                  List Your Space
                  {isRouteActive("/host/host-listing") && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-primary"
                      transition={indicatorTransition}
                    />
                  )}
                </button>
                <NavLink to="/host/dashboard" className={desktopNavClass} activeClassName={desktopActiveClass}>
                  Host Dashboard
                  {isRouteActive("/host/dashboard") && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-primary"
                      transition={indicatorTransition}
                    />
                  )}
                </NavLink>
                <NavLink to="/my-bookings" className={desktopNavClass} activeClassName={desktopActiveClass}>
                  My Bookings
                  {isRouteActive("/my-bookings") && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-primary"
                      transition={indicatorTransition}
                    />
                  )}
                </NavLink>
              </>
            )}
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {!loading &&
              (user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <User className="w-4 h-4" />
                      <span className="max-w-[110px] truncate">
                        {user?.fullName || user?.email?.split("@")[0]}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {hasEmailAuth() && (
                      <DropdownMenuItem onClick={() => navigate("/profile")}>My Profile</DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => navigate("/vehicles")}>My Vehicles</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-danger focus:text-danger focus:bg-danger-surface"
                    >
                      <LogOut className="w-4 h-4 mr-2" /> Log Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <AuthButtons />
              ))}
          </div>

          <div className="flex items-center gap-1 md:hidden shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-control text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </nav>

        {isOpen && (
          <div className="md:hidden bg-card border-t border-border px-4 py-3 space-y-1">
            <NavLink
              to="/search"
              className={mobileNavClass}
              activeClassName={mobileActiveClass}
              onClick={() => setIsOpen(false)}
            >
              Find Parking
            </NavLink>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    handleHostAction();
                  }}
                  className={cn(
                    mobileNavClass,
                    "w-full text-left",
                    isRouteActive("/host/host-listing") && mobileActiveClass,
                  )}
                >
                  List Your Space
                </button>
                <NavLink
                  to="/host/dashboard"
                  className={mobileNavClass}
                  activeClassName={mobileActiveClass}
                  onClick={() => setIsOpen(false)}
                >
                  Host Dashboard
                </NavLink>
                <NavLink
                  to="/my-bookings"
                  className={mobileNavClass}
                  activeClassName={mobileActiveClass}
                  onClick={() => setIsOpen(false)}
                >
                  My Bookings
                </NavLink>
                {hasEmailAuth() && (
                  <NavLink
                    to="/profile"
                    className={mobileNavClass}
                    activeClassName={mobileActiveClass}
                    onClick={() => setIsOpen(false)}
                  >
                    My Profile
                  </NavLink>
                )}
                <NavLink
                  to="/vehicles"
                  className={mobileNavClass}
                  activeClassName={mobileActiveClass}
                  onClick={() => setIsOpen(false)}
                >
                  My Vehicles
                </NavLink>
              </>
            )}
            <div className="flex gap-2 pt-3 mt-2 border-t border-border items-center">
              {!loading &&
                (user ? (
                  <Button
                    variant="outline"
                    className="flex-1 min-h-[44px]"
                    onClick={() => {
                      setIsOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut className="w-4 h-4 mr-1.5" /> Log Out
                  </Button>
                ) : (
                  <div className="w-full" onClick={() => setIsOpen(false)}>
                    <AuthButtons />
                  </div>
                ))}
            </div>
          </div>
        )}
      </header>

      <HostOnboardingModal open={hostModalOpen} onOpenChange={setHostModalOpen} />
    </>
  );
};

export default Navbar;
