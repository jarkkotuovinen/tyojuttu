import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ActivityService } from './activity.service';
import { Activity } from './entities/activity.entity';
import { CreateActivityInput } from './dto/create-activity.input';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, User } from '../auth/current-user.decorator';

@Resolver(() => Activity)
@UseGuards(AuthGuard)
export class ActivityResolver {
  constructor(private readonly activityService: ActivityService) {}

  @Mutation(() => Activity)
  async createActivity(
    @Args('input') createActivityInput: CreateActivityInput,
    @CurrentUser() user: User,
  ): Promise<Activity> {
    return this.activityService.create(user.userId, createActivityInput);
  }

  @Query(() => [Activity], { name: 'activities' })
  async findActivities(
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 20 })
    limit: number,
    @CurrentUser() user: User,
  ): Promise<Activity[]> {
    return this.activityService.findByUser(user.userId, limit);
  }

  @Query(() => [Activity], { name: 'activitiesByProject' })
  async findActivitiesByProject(
    @Args('projectId') projectId: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 20 })
    limit: number,
  ): Promise<Activity[]> {
    return this.activityService.findByProject(projectId, limit);
  }

  @Query(() => [Activity], { name: 'activitiesByType' })
  async findActivitiesByType(
    @Args('activityType') activityType: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 20 })
    limit: number,
  ): Promise<Activity[]> {
    return this.activityService.findByType(activityType, limit);
  }

  @Mutation(() => Boolean)
  async deleteActivity(
    @Args('activityId') activityId: string,
    @CurrentUser() user: User,
  ): Promise<boolean> {
    return this.activityService.delete(user.userId, activityId);
  }
}
