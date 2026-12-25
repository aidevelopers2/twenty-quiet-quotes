import { useEffect, useState } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineFrontComponent, PageLayoutType } from 'twenty-sdk/define';
import { Text } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import { UNDECIDED_QUOTES_PATH } from 'src/constants/undecided-quotes-path';
import { describeUndecidedQuotes } from 'src/lib/describe-undecided-quotes';
import { type QuotesSummary } from 'src/lib/quiet-quotes';

const UndecidedQuotesWidget = () => {
  const theme = useTheme();
  const [message, setMessage] = useState('Counting undecided quotes...');

  useEffect(() => {
    new RestApiClient()
      .get<QuotesSummary>(`/s${UNDECIDED_QUOTES_PATH}`)
      .then((summary) => setMessage(describeUndecidedQuotes(summary)))
      .catch(() =>
        setMessage('Could not count the quotes. Reload to try again.'),
      );
  }, []);

  return (
    <div style={{ padding: theme.spacing[4] }}>
      <Text role="status" size="lg" weight="medium" color="primary">
        {message}
      </Text>
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: '33f6bf2f-c0be-4432-9819-f93a250c9e77',
  name: 'Undecided quotes',
  description:
    'How many quotes still wait for a yes or no, and what they are worth.',
  component: UndecidedQuotesWidget,
  widgetAvailability: { pageLayoutType: PageLayoutType.DASHBOARD },
});
