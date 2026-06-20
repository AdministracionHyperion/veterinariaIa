interface BrandMarkProps {
  className?: string;
  imageClassName?: string;
  testId?: string;
}

const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'h-11 w-11 rounded-2xl',
  imageClassName = 'h-full w-full',
  testId,
}) => (
  <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`} data-testid={testId}>
    <img src="/favicon.svg" alt="" aria-hidden="true" className={`${imageClassName} object-cover`} />
  </span>
);

export default BrandMark;
