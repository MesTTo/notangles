import { Body, Controller, Post } from '@nestjs/common';
import { AutoService } from './auto.service';
import { autoDTO, ExplainChoiceDTO } from './dto/auto.dto';

@Controller('auto')
export class AutoController {
  constructor(private readonly autoService: AutoService) {}

  @Post()
  async create(@Body() userRequestConstraints: autoDTO) {
    return await this.autoService.getAutoTimetable(userRequestConstraints);
  }

  @Post('explain')
  async explain(@Body() request: ExplainChoiceDTO) {
    return await this.autoService.explainChoice(request);
  }
}
