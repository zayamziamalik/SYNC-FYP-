from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('businesses', '0009_businessinfluenceridentityreveal'),
    ]

    operations = [
        migrations.AddField(
            model_name='collaborationrequest',
            name='rating_by_business',
            field=models.PositiveSmallIntegerField(
                blank=True,
                null=True,
                validators=[MinValueValidator(1), MaxValueValidator(5)],
                help_text='1–5 rating the brand gives the creator when marking complete',
            ),
        ),
        migrations.AddField(
            model_name='collaborationrequest',
            name='rating_by_influencer',
            field=models.PositiveSmallIntegerField(
                blank=True,
                null=True,
                validators=[MinValueValidator(1), MaxValueValidator(5)],
                help_text='1–5 rating the creator gives the brand when marking complete',
            ),
        ),
    ]
