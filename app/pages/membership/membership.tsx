import { PageSections } from '~/components'
import type { ContentSection } from '~/content'
import { Text } from '~/design-system'

export interface MembershipPageProps {
  title: string
  sections: ContentSection[]
}

export function MembershipPage({ title, sections }: MembershipPageProps) {
  return (
    <div className="flex flex-col gap-10">
      <Text.H1>{title}</Text.H1>
      <PageSections sections={sections} />
    </div>
  )
}
