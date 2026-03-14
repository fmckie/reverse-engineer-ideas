export interface TweetSource {
  tweetUrl: string;
  tweetId: string;
  author: string;
  authorHandle: string;
  headline: string;
  description: string;
  videoUrl?: string;
  postedAt: string;
}

export interface CarouselAssets {
  titleCardPath: string;
  videoPath: string;
  caption: string;
  source: TweetSource;
}

export interface PublishResult {
  success: boolean;
  carouselId?: string;
  error?: string;
  publishedAt?: string;
}

export interface PipelineResult {
  source: TweetSource;
  assets?: CarouselAssets;
  publish?: PublishResult;
  error?: string;
  duration: number;
}

export interface VideoMetadata {
  width: number;
  height: number;
  duration: number;
  codec: string;
  fps: number;
}

export interface TitleCardOptions {
  headline: string;
  source: string;
  date: string;
  outputPath: string;
  width?: number;
  height?: number;
  bgColor?: string;
  accentColor?: string;
}
