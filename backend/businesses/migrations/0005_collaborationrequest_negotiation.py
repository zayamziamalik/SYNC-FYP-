from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0004_businesssearch_audience_locations'),
    ]

    operations = [
        migrations.AddField(
            model_name='collaborationrequest',
            name='business_offer_count',
            field=models.PositiveSmallIntegerField(
                default=1,
                help_text='How many times the business has set a price (initial request counts as 1)',
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='influencer_counter_count',
            field=models.PositiveSmallIntegerField(
                default=0,
                help_text='How many counter-prices the influencer has proposed',
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='negotiation_pending_with',
            field=models.CharField(
                choices=[('BUSINESS', 'Business'), ('INFLUENCER', 'Influencer')],
                db_index=True,
                default='INFLUENCER',
                help_text='Who must take the next action while status is pending',
                max_length=12,
            ),
        ),
    ]
