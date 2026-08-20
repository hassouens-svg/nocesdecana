import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";
import { VENDORS_DURATION, VendorsVideo } from "./VendorsVideo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="main" component={MainVideo} durationInFrames={1406} fps={25} width={1920} height={1080} />
    <Composition id="vendors" component={VendorsVideo} durationInFrames={VENDORS_DURATION} fps={25} width={1920} height={1080} />
  </>
);

