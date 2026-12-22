from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0003_credittransaction'),
    ]

    operations = [
        migrations.AlterField(
            model_name='credittransaction',
            name='kind',
            field=models.CharField(
                choices=[
                    ('PURCHASE', 'Purchase'),
                    ('REVEAL', 'Reveal'),
                    ('SEARCH', 'Search'),
                ],
                max_length=16,
            ),
        ),
    ]
