'use client';

import { InteractiveInfraDiagram } from './InteractiveInfraDiagram';
import { TraditionalVsCloudDiagram } from './TraditionalVsCloudDiagram';
import { CloudServiceModelsDiagram } from './CloudServiceModelsDiagram';
import { IamAccessFlowDiagram } from './IamAccessFlowDiagram';
import { ElbAsgFlowDiagram } from './ElbAsgFlowDiagram';
import { VpcNetworkingDiagram } from './VpcNetworkingDiagram';

export function DiagramRenderer({
  diagramId,
  title,
  caption,
}: {
  diagramId?: string;
  title?: string;
  caption?: string;
}) {
  switch (diagramId) {
    case 'traditional-vs-cloud':
      return <TraditionalVsCloudDiagram title={title} caption={caption} />;
    case 'cloud-service-models':
      return <CloudServiceModelsDiagram title={title} caption={caption} />;
    case 'iam-access-flow':
      return <IamAccessFlowDiagram title={title} caption={caption} />;
    case 'elb-asg-flow':
      return <ElbAsgFlowDiagram title={title} caption={caption} />;
    case 'vpc-networking':
      return <VpcNetworkingDiagram title={title} caption={caption} />;
    case 'region-az-preview':
    case 'aws-global-infrastructure':
    default:
      return <InteractiveInfraDiagram title={title} caption={caption} />;
  }
}
