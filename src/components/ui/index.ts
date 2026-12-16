/**
 * The design system's public surface. Import from "@/components/ui" —
 * never reach into a file directly, so a component can be moved or split
 * without touching call sites. Files inside this folder import each other
 * by relative path, never through this barrel.
 */

// Layout
export { Container } from "./Container";
export { Section } from "./Section";
export { Card } from "./Card";

// Typography
export { Eyebrow } from "./Eyebrow";
export { SectionHeading } from "./SectionHeading";
export { Index } from "./IndexNumber";
export { RiseWords, wordCount } from "./RiseWords";

// Actions
export { ButtonLink } from "./ButtonLink";
export { TextLink } from "./TextLink";

// Data display
export { Icon, Monogram, type IconName } from "./Icon";
export { Logo } from "./Logo";
export { IconTile } from "./IconTile";
export { CheckItem } from "./CheckItem";
export { CountUp } from "./CountUp";
export { CountUpMoney } from "./CountUpMoney";
export { LinkPendingChevron } from "./LinkPendingChevron";

// States
export { Skeleton } from "./Skeleton";
export { EmptyState } from "./EmptyState";
export { ErrorState } from "./ErrorState";
export { RetryButton } from "./RetryButton";
export { PullToRefresh } from "./PullToRefresh";
export { Stepper } from "./Stepper";
export { StickyActionBar } from "./StickyActionBar";
export { SegmentedControl } from "./SegmentedControl";
export { ChoiceCard } from "./ChoiceCard";
export { Switch } from "./Switch";
export { Tabs } from "./Tabs";
export { Sheet } from "./Sheet";
export { CopyButton } from "./CopyButton";

// Forms
export { Checkbox, Field, FormError, SubmitButton, TextInput, errorProps, inputClass } from "./FormFields";
export { CountryPicker } from "./CountryPicker";
export { PhoneInput } from "./PhoneInput";
export { CountryFlag } from "./CountryFlag";
export { AvailabilityHint } from "./AvailabilityHint";
