from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('influencers', '0007_audience_location_age_json'),
    ]

    operations = [
        migrations.AddField(
            model_name='influencerprofile',
            name='profile_picture_url',
            field=models.URLField(
                blank=True,
                max_length=500,
                null=True,
                help_text='Instagram profile picture URL (fetched from Graph API)',
            ),
        ),
    ]
